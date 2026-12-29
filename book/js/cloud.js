/* الربط بـ Supabase.
   الفكرة: db يفضل نسخة محلية، وأي تغيير من صاحب النشاط بيتبعت للقاعدة بمقارنته بآخر نسخة وصلت منها.
   حجز العميل بيروح بدوال create_booking و create_stay و create_seats. */
const CLOUD = window.CLOUD_OVERRIDE || { url: 'https://lqsnbtgwiomkbjpgdxav.supabase.co', key: 'sb_publishable_1ClXMiQ60aiZz76f_OjLIA_EXaB6Z-D' }; // المفتاح العام، آمن في المتصفح
/* الموقع المنشور بيشتغل على القاعدة، و ?demo=1 هي النسخة التجريبية على الجهاز */
const urlFlags = new URLSearchParams(location.search);
const cloudOn = urlFlags.get('cloud') === '1' || (!urlFlags.has('demo') && location.hostname.endsWith('.github.io'));

if (cloudOn) (() => {
  const LS = 'bookvo.cloud';
  let verifyReady = false, geo = false, admin = false, session = null, snap = {}, mine = { list: [], favs: [] }, queue = Promise.resolve();
  try { const x = JSON.parse(localStorage.getItem(LS)); session = x?.session || null; mine = x?.mine || mine; } catch (e) { /* أول مرة */ }
  const persist = () => { try { localStorage.setItem(LS, JSON.stringify({ session, mine })); } catch (e) { /* التخزين مقفول */ } };
  uid = () => crypto.randomUUID();

  /* ---------- الاتصال ---------- */
  async function call(path, { method = 'GET', body, auth = true, prefer } = {}) {
    if (auth && session && session.expires_at * 1000 < Date.now() + 60000) await refresh();
    const headers = { apikey: CLOUD.key, 'content-type': 'application/json' };
    if (auth && session) headers.authorization = 'Bearer ' + session.access_token;
    if (prefer) headers.prefer = prefer;
    /* طلب واقف على نت ضعيف ما يعلّقش الصفحة: القراءة بتتقطع بعد 15 ثانية (الحفظ لأ، عشان ما يتسجلش مرتين) */
    const stop = method === 'GET' || path.startsWith('/rest/v1/rpc/') && !/create_|cancel_|move_|change_|add_|join_|apply_/.test(path) ? new AbortController() : null;
    const timer = stop && setTimeout(() => stop.abort(), 15000);
    let r, text;
    try {
      r = await fetch(CLOUD.url + path, { method, headers, body: body && JSON.stringify(body), signal: stop?.signal });
      text = await r.text();
    } finally { clearTimeout(timer); }
    const data = text ? JSON.parse(text) : null;
    if (!r.ok) throw new Error(data?.message || data?.msg || data?.error_description || r.status);
    return data;
  }
  async function refresh() {
    try { session = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: session.refresh_token } }); }
    catch (e) { session = null; sessionStorage.removeItem('miaadak.owner'); }
    persist();
  }
  const rest = (path, o) => call('/rest/v1/' + path, o);
  const rpc = (fn, args, auth = false) => call('/rest/v1/rpc/' + fn, { method: 'POST', body: args, auth });
  const fail = e => toast(t(ERRORS[Object.keys(ERRORS).find(k => String(e.message).includes(k))] || 'Could not reach the server, try again'));
  const ERRORS = {
    bookings_barber_id_during_excl: 'That time was just taken, pick another', too_many_bookings: 'You already have 3 open bookings with this number',
    bad_phone: 'That mobile number is not valid', shop_closed: 'No longer available, pick another', day_closed: 'This day is closed, reopen it from Daily close first',
    'Invalid login': 'Wrong email or password', 'already registered': 'This email already has an account', 'Email not confirmed': 'Confirm your email first',
    'at least 6': 'Password must be at least 6 characters', not_available: 'No longer available, pick another', deposit_required: 'A deposit is needed to confirm this booking', deposit_unavailable: 'This number missed appointments before. Please call the place to book.',
    shop_not_found: 'This place is not accepting bookings yet', shop_closed: 'The place is closed on this day', bookings_barber_id_during_excl: 'That time was just taken, pick another', not_allowed: 'You can rate after the visit is finished'
  };

  /* ---------- الوقت: توقيت الدولة <-> UTC ---------- */
  const parts = (ms, tz) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map(p => [p.type, p.value]));
  const local = (ms, tz) => { const p = parts(ms, tz); return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
  function toUtc(date, min, tz) {
    const want = dayIndex(date) * 864e5 + min * 6e4;
    let ms = want;
    for (let i = 0; i < 2; i++) { const x = local(ms, tz); ms += want - (dayIndex(x.date) * 864e5 + x.min * 6e4); }
    return new Date(ms).toISOString();
  }
  const range = (b, s) => `[${toUtc(b.date, b.start, countryOf(s).tz)},${toUtc(b.date, b.start + b.dur, countryOf(s).tz)})`;
  /* بداية الحجز بيوم الشغل: بعد نص الليل بيتحسب على اليوم اللي قبله */
  function fromRange(during, s) {
    const [a, z] = during.replace(/[[\]()"\\]/g, '').split(',').map(x => Date.parse(x.replace(' ', 'T').replace(/\+00$/, 'Z')));
    let { date, min } = local(a, countryOf(s).tz);
    const { close } = hours(s);
    if (close > 1440 && min < close - 1440) { date = addDays(date, -1); min += 1440; }
    return { date, start: min, dur: Math.round((z - a) / 6e4) };
  }

  /* ---------- تحويل الصفوف ---------- */
  const shopIn = r => ({ id: r.id, type: r.type, country: r.country, name: r.name, gov: r.gov, city: r.city, address: r.address, phone: r.phone, open: r.opens.slice(0, 5), close: r.closes.slice(0, 5),
    step: TYPES[r.type]?.step || 15, approved: r.approved !== false, offDays: r.off_days, loyalty: r.loyalty, coupons: [], deposit: +(r.deposit || 0), pay: { instapay: r.instapay, wallet: r.wallet }, demo: false, owner: r.owner_id, photos: [], lat: r.lat ?? null, lng: r.lng ?? null,
    barbers: (r.barbers || []).map(b => ({ id: b.id, name: b.name, commission: +(b.commission || 0), active: b.active })),
    services: (r.services || []).filter(x => x.active).map(x => ({ id: x.id, name: x.name, dur: x.minutes, price: +x.price, qty: x.qty, addonOf: x.addon_of || '' })),
    trips: (r.trips || []).map(x => { const at = local(Date.parse(x.starts_at), countryOf(r).tz); return { id: x.id, serviceId: x.service_id, date: at.date, time: hhmm(at.min), seats: x.seats, price: +x.price }; }) });
  const extras = r => r.days ? { days: r.days, dur: r.days * 1440 } : r.trip_id ? { tripId: r.trip_id, seats: r.seats } : {};
  const bookingIn = (r, s) => ({ id: r.id, code: r.id.slice(-5).toUpperCase(), shopId: r.shop_id, barberId: r.barber_id || '', ...fromRange(r.during, s), ...extras(r), services: r.services.map((x, i) => ({ ...x, dur: x.minutes, ...(r.service_id && !i ? { id: r.service_id } : {}) })), total: +r.total,
    name: r.client_name, phone: r.client_phone, online: !!r.online, made: r.created_at?.slice(0, 10), status: r.status, note: r.note, address: r.address, r24: !!r.reminded_day_at, r2: !!r.reminded_2h_at,
    coupon: r.coupon || '', couponPercent: r.coupon_percent, prepay: r.prepay_method ? { method: r.prepay_method, ref: r.prepay_ref, amount: +(r.deposit || 0) || +r.total } : null, deposit: +(r.deposit || 0), depositOk: !!r.deposit_ok,
    pay: r.paid_on ? { method: r.pay_method, discount: +r.discount, tip: +r.tip, commission: +r.commission, date: r.paid_on } : undefined });

  /* كل جدول: الصفوف المحلية لمحل صاحب الحساب بشكل صفوف القاعدة */
  const TABLES = {
    shops: s => [{ id: s.id, type: s.type, country: s.country, name: s.name, gov: s.gov, city: s.city, address: s.address, phone: s.phone, opens: s.open, closes: s.close, off_days: s.offDays, loyalty: s.loyalty, deposit: s.deposit || 0, instapay: s.pay.instapay, wallet: s.pay.wallet, ...(geo ? { lat: s.lat ?? null, lng: s.lng ?? null } : {}) }],
    barbers: s => s.barbers.map(b => ({ id: b.id, shop_id: s.id, name: b.name, commission: b.commission, active: b.active })),
    services: s => s.services.map(x => ({ id: x.id, shop_id: s.id, name: x.name, minutes: x.dur || 60, qty: x.qty || 1, price: x.price, active: true, ...(addonsReady ? { addon_of: x.addonOf || null } : {}) })),
    trips: s => s.trips.map(x => ({ id: x.id, shop_id: s.id, service_id: x.serviceId, starts_at: toUtc(x.date, toMin(x.time), countryOf(s).tz), seats: x.seats, price: x.price })),
    products: s => db.products.filter(p => p.shopId === s.id).map(p => ({ id: p.id, shop_id: s.id, name: p.name, price: p.price, cost: p.cost, qty: p.qty })),
    bookings: s => db.bookings.filter(b => b.shopId === s.id && !b.busy).map(b => ({ id: b.id, shop_id: s.id, barber_id: b.barberId || null, service_id: b.days ? b.services[0].id : null, days: b.days || null, trip_id: b.tripId || null, seats: b.seats || null, client_name: b.name, client_phone: b.phone, during: range(b, s),
      services: b.services.map(x => ({ name: x.name, price: x.price, minutes: x.dur })), total: b.total, status: b.status, deposit_ok: !!b.depositOk, note: b.note || '', address: b.address || '',
      pay_method: b.pay?.method ?? null, discount: b.pay?.discount || 0, tip: b.pay?.tip || 0, commission: b.pay?.commission ?? null, paid_on: b.pay?.date ?? null, r24: !!b.r24, r2: !!b.r2 })),
    coupons: s => (s.coupons || []).map(c => ({ id: c.id, shop_id: s.id, code: c.code, percent: c.percent, until: c.until, active: c.active, ...(extrasReady ? { in_game: !!c.in_game } : {}), ...(offersReady ? { is_offer: !!c.is_offer } : {}) })),
    moves: s => [...db.moves.filter(m => m.shopId === s.id).map(m => ({ id: m.id, shop_id: s.id, day: m.date, type: m.type, amount: m.amount, method: 'cash', barber_id: m.barberId || null, product_id: null, qty: null, note: m.note })),
      ...db.sales.filter(x => x.shopId === s.id).map(x => ({ id: x.id, shop_id: s.id, day: x.date, type: 'sale', amount: x.amount, method: x.method, barber_id: null, product_id: x.productId, qty: x.qty, note: '' }))],
    daily_closes: s => Object.entries(db.closes).filter(([k]) => k.startsWith(s.id + '|')).map(([k, c]) => { const day = k.split('|')[1];
      return { id: day, shop_id: s.id, day, opening: c.opening, counted: c.counted, expected: Math.round((c.counted - c.diff) * 100) / 100, note: c.note, locked: c.locked, reopened: c.reopened || 0 }; }),
    owner_records: s => !recordsReady ? [] : (db.records || []).filter(r => r.shopId === s.id).map(r => ({ id: r.id, shop_id: s.id, kind: r.kind, data: r.data, public: ['closed', 'reply', 'leave'].includes(r.kind) }))
  };
  const owned = () => db.shops.filter(s => session && s.owner === session.user.id);
  /* الموظف بيكتب في الحجوزات بس، وصاحب المكان في كل جداوله */
  let staffMe = null;
  currentStaff = () => staffMe;
  myShops = owned;
  const writable = () => [...owned(), ...db.shops.filter(s => s.id === staffMe?.shopId && !owned().includes(s))];
  const tablesFor = s => owned().includes(s) ? Object.keys(TABLES) : ['bookings'];
  const snapshot = () => { snap = {}; for (const s of writable()) for (const k of tablesFor(s)) for (const row of TABLES[k](s)) snap[`${k}|${s.id}|${row.id}`] = JSON.stringify(row); };
  /* r24/r2 أعمدة وقت في القاعدة */
  const wire = (table, row, old) => {
    const x = { ...row };
    if (table === 'bookings') { for (const [k, col] of [['r24', 'reminded_day_at'], ['r2', 'reminded_2h_at']]) { if (x[k] && !old?.[k]) x[col] = new Date().toISOString(); delete x[k]; } }
    if (table === 'daily_closes') delete x.id;
    return x;
  };
  async function push() {
    const seen = new Set(), ops = [];
    for (const s of writable()) for (const table of tablesFor(s)) for (const row of TABLES[table](s)) {
      const key = `${table}|${s.id}|${row.id}`, now_ = JSON.stringify(row); seen.add(key);
      if (snap[key] === now_) continue;
      ops.push({ table, s, row, old: snap[key] && JSON.parse(snap[key]), key, json: now_ });
    }
    // ترتيب الإضافة مهم: المحل قبل توابعه
    for (const o of ops) {
      const where = o.table === 'daily_closes' ? `shop_id=eq.${o.s.id}&day=eq.${o.row.day}` : `id=eq.${o.row.id}`;
      let body = wire(o.table, o.row, o.old);
      if (o.old) { // نبعت الأعمدة اللي اتغيرت بس
        body = Object.fromEntries(Object.entries(body).filter(([k, v]) => k.startsWith('reminded') || JSON.stringify(o.old[k]) !== JSON.stringify(v)));
        await rest(`${o.table}?${where}`, { method: 'PATCH', body });
      } else await rest(o.table, { method: 'POST', body });
      snap[o.key] = o.json;
    }
    for (const key of Object.keys(snap)) if (!seen.has(key)) {
      const [table, , id] = key.split('|');
      if (table === 'services') await rest(`services?id=eq.${id}`, { method: 'PATCH', body: { active: false } });
      if (table === 'owner_records') await rest(`owner_records?id=eq.${id}`, { method: 'DELETE' });
      delete snap[key];
    }
  }
  save = () => {
    mine.favs = db.favs; mine.remind = db.remind; mine.sent = db.sent; persist();
    queue = queue.then(push).catch(async e => { fail(e); await pull(); render(true); }); // القاعدة هي المرجع لو فشل الحفظ
  };

  /* ---------- التحميل ---------- */
  /* كل الصفوف على دفعات */
  async function all(path) {
    const out = [];
    for (;;) { const page = await rest(`${path}&limit=1000&offset=${out.length}`); out.push(...page); if (page.length < 1000) return out; }
  }
  const PUB = 'bookvo.public';
  let first = true, next = null;
  const recall = () => { try { const x = JSON.parse(localStorage.getItem(PUB)); return x && Date.now() - x.at < 7 * 864e5 ? x.data : null; } catch (e) { return null; } };
  const keep = data => { try { localStorage.setItem(PUB, JSON.stringify({ at: Date.now(), data })); } catch (e) { /* التخزين مقفول أو مليان */ } };
  async function pull() {
    /* سؤال المدير الأول (وهو اللي بيجدد الدخول لو قرب يخلص)، وبعده كل الأسئلة مع بعض عشان التحميل يبقى سريع */
    admin = !!session && await rpc('is_admin', {}, true).catch(() => false);
    const probe = p => p.then(() => true, () => false); // ملف تحديث لسه ماتشغلش على القاعدة = الميزة بتستنى
    /* البيانات العامة (من غير دخول) بتتحفظ على الجهاز: المرة الجاية بتظهر على طول وبعدين بتتحدث في الخلفية */
    const ask = () => Promise.all([
      probe(rest('shops?select=lat&limit=1', { auth: false })),
      rest('business_types?select=code', { auth: false }),
      rest('shops?select=*,barbers(id,shop_id,name,active),services(*),trips(*)&order=created_at', { auth: !!session }),
      rest('reviews?select=*', { auth: false }),
      probe(rpc('move_booking', { p_id: '00000000-0000-0000-0000-000000000000', p_token: '00000000-0000-0000-0000-000000000000', p_barber: '00000000-0000-0000-0000-000000000000', p_start: new Date().toISOString() })),
      probe(rpc('change_booking', { p_id: '00000000-0000-0000-0000-000000000000', p_token: '00000000-0000-0000-0000-000000000000', p_barber: '00000000-0000-0000-0000-000000000000', p_start: new Date().toISOString(), p_services: null, p_note: null })),
      probe(rpc('check_coupon', { p_shop: '00000000-0000-0000-0000-000000000000', p_code: 'x' })),
      all('shop_photos?select=*&order=created_at').catch(() => null),
      probe(rpc('extras_ready', {})), probe(rpc('verify_ready', {})), probe(rpc('addons_ready', {})), rpc('todays_offers', {}).catch(() => null),
      rest('owner_records?select=*&public=is.true', { auth: false }).catch(() => null)
    ]);
    let found = next; next = null;
    if (!found && !session && first) {
      const old = recall();
      if (old) {
        found = old;
        ask().then(fresh => {
          keep(fresh);
          if (JSON.stringify(fresh) !== JSON.stringify(old)) { next = fresh; load().then(() => { busyFor = ''; render(true); loadBusy().catch(() => {}); }); }
        }).catch(() => {});
      }
    }
    if (!found) { found = await ask(); if (!session) keep(found); }
    first = false;
    const [hasGeo, kinds, shops, reviews, hasMove, hasEdits, hasCoupons, photos, hasExtras, hasVerify, hasAddons, offers, shared] = found;
    geo = hasGeo;
    TYPES.delivery.live = kinds.some(x => x.code === 'delivery');
    /* حالة حجوزات العميل بتتغير عند صاحب المكان: بنسأل عنها عشان يقدر يقيّم */
    await Promise.all(mine.list.filter(b => b.token && b.status === 'booked').slice(0, 15).map(async b => { b.status = await rpc('booking_state', { p_id: b.id, p_token: b.token }).catch(() => null) || b.status; }));
    await Promise.all(mine.list.filter(b => b.token && b.deposit && !b.depositOk && b.status === 'booked').slice(0, 15).map(async b => { b.depositOk = await rpc('booking_deposit', { p_id: b.id, p_token: b.token }).catch(() => false); }));
    persist();
    db = { v: 1, shops: shops.map(shopIn), bookings: [], moves: [], sales: [], products: [], reviews: [], closes: {}, mine: mine.list.map(b => b.id), favs: mine.favs, remind: mine.remind, sent: mine.sent };
    db.reviews = reviews.map(r => ({ id: r.booking_id, bookingId: r.booking_id, shopId: r.shop_id, name: r.name || t('Client'), stars: r.stars, text: r.body }));
    couponsReady = hasCoupons;
    moveReady = hasMove;
    editsReady = hasEdits;
    offersReady = !!offers;
    recordsReady = !!shared;
    const recordIn = r => ({ id: r.id, shopId: r.shop_id, kind: r.kind, data: r.data });
    db.records = (shared || []).filter(r => !owned().some(s => s.id === r.shop_id)).map(recordIn);
    if (recordsReady) for (const s of owned()) db.records.push(...(await all(`owner_records?shop_id=eq.${s.id}&order=id`)).map(recordIn));
    cloudOffers = (offers || []).map(o => ({ shopId: o.shop_id, code: o.code, percent: o.percent }));
    photosReady = !!photos;
    for (const p of photos || []) db.shops.find(s => s.id === p.shop_id)?.photos.push({ id: p.id, path: p.path, url: `${CLOUD.url}/storage/v1/object/public/shop-photos/${p.path}` });
    extrasReady = hasExtras;
    document.querySelector('#feedback').hidden = !extrasReady;
    if (extrasReady && admin) db.feedback = await rest('feedback?select=*&order=created_at', { auth: true });
    if (extrasReady) for (const s of owned()) {
      s.waitlist = await all(`waitlist?shop_id=eq.${s.id}&order=created_at`);
      s.views = Object.fromEntries((await all(`shop_views?shop_id=eq.${s.id}&order=day`)).map(v => [v.day, v.views]));
    }
    /* العمولات لصاحب المكان بس (قبل update-7 الدالة مش موجودة فبنقرا العمود) */
    for (const s of owned()) {
      const team = await rpc('shop_team', { p_shop: s.id }, true).catch(() => rest(`barbers?select=id,commission&shop_id=eq.${s.id}`));
      for (const b of s.barbers) b.commission = +(team.find(x => x.id === b.id)?.commission || 0);
    }
    verifyReady = hasVerify;
    reportsReady = verifyReady;
    addonsReady = hasAddons;
    for (const k of WORLD_TYPES) TYPES[k].live = addonsReady; // الأنواع الجديدة محتاجة القاعدة تعرفها
    if (verifyReady && admin) db.reports = await rest('reports?select=*&order=created_at', { auth: true });
    if (verifyReady && admin) db.checks = await rest('shop_verifications?select=*', { auth: true });
    for (const s of owned()) {
      const q = `shop_id=eq.${s.id}`;
      if (couponsReady) s.coupons = await all(`coupons?${q}&order=id`);
      const [bookings, products, moves, closes] = await Promise.all([['bookings', 'id'], ['products', 'id'], ['moves', 'id'], ['daily_closes', 'day']].map(([x, key]) => all(`${x}?${q}&order=${key}`)));
      db.bookings.push(...bookings.map(r => bookingIn(r, s)));
      db.products.push(...products.map(p => ({ id: p.id, shopId: s.id, name: p.name, price: +p.price, cost: +p.cost, qty: p.qty })));
      for (const m of moves) {
        if (m.type === 'sale') db.sales.push({ id: m.id, shopId: s.id, productId: m.product_id, qty: m.qty, amount: +m.amount, cost: m.qty * (db.products.find(p => p.id === m.product_id)?.cost || 0), method: m.method, date: m.day });
        else db.moves.push({ id: m.id, shopId: s.id, date: m.day, type: m.type, amount: +m.amount, barberId: m.barber_id || '', note: m.note });
      }
      for (const c of closes) db.closes[closeKey(s.id, c.day)] = { opening: +c.opening, counted: +c.counted, diff: Math.round((c.counted - c.expected) * 100) / 100, note: c.note, locked: c.locked, reopened: c.reopened };
    }
    /* حساب موظف: حجوزات مكانه بس (القاعدة هي اللي بتحدد إيه اللي يشوفه) */
    staffMe = null;
    if (session && recordsReady) {
      const [m] = await rpc('my_staff', {}, true).catch(() => []) || [];
      const s = m && db.shops.find(x => x.id === m.shop_id);
      if (s && !owned().includes(s)) {
        staffMe = { id: m.id, shopId: m.shop_id, barberId: m.barber_id || '', name: m.name };
        for (const b of s.barbers) if (b.id === m.barber_id) b.commission = 0;
        db.bookings.push(...(await all(`bookings?shop_id=eq.${s.id}&order=id`)).map(r => bookingIn(r, s)));
      }
    }
    for (const s of owned()) {
      db.staff = [...(db.staff || []), ...(recordsReady ? await all(`staff?shop_id=eq.${s.id}&order=id`) : []).map(r => ({ id: r.id, shopId: r.shop_id, name: r.name, barberId: r.barber_id || '', role: r.role || '', code: r.code || '', joined: !!r.user_id }))];
      if (recordsReady) rolesReady = await rest('staff?select=role&limit=1').then(() => true, () => false);
      db.surveys = [...(db.surveys || []), ...(recordsReady ? await all(`surveys?shop_id=eq.${s.id}&order=booking_id`) : []).map(r => ({ bookingId: r.booking_id, shopId: r.shop_id, score: r.score, again: r.again, note: r.note, date: r.created_at.slice(0, 10) }))];
    }
    snapshot();
    // حجوزات العميل على جهازه
    for (const b of mine.list) if (!db.bookings.some(x => x.id === b.id) && db.shops.some(s => s.id === b.shopId)) db.bookings.push({ ...b });
  }
  load = async () => { try { await pull(); } catch (e) { db = { v: 1, shops: [], bookings: [], moves: [], sales: [], products: [], reviews: [], closes: {}, mine: [], favs: [] }; fail(e); } };

  /* المواعيد المشغولة في المحل المفتوح (من غير بيانات العملاء) */
  let busyFor = '';
  async function loadBusy(force) {
    const [, page, id] = location.hash.split('/'), s = page === 'shop' && shopById(id);
    if (!s || (!force && busyFor === id && !wiz?.moveId) || owned().includes(s)) return;
    busyFor = id;
    const timed = modeOf(s) === 'time';
    const rows = await (timed ? rpc('busy_times', { p_shop: id, p_from: new Date(Date.now() - 864e5).toISOString(), p_to: new Date(Date.now() + 31 * 864e5).toISOString() }) : rpc('shop_usage', { p_shop: id }));
    db.bookings = db.bookings.filter(b => !b.busy);
    /* وإنت بتغيّر ميعادك، ميعادك القديم ما يتحسبش مشغول */
    const own = wiz?.moveId && mine.list.find(x => x.id === wiz.moveId);
    if (timed) db.bookings.push(...rows.map(r => ({ busy: true, id: uid(), shopId: id, barberId: r.barber_id, status: 'booked', ...fromRange(r.during, s) })).filter(x => !own || !(x.barberId === own.barberId && x.date === own.date && x.start === own.start)));
    else db.bookings.push(...rows.filter(r => !db.bookings.some(b => b.id === r.id)).map(r => ({ busy: true, id: r.id, shopId: id, status: 'booked', date: local(Date.parse(r.starts_at), countryOf(s).tz).date, ...extras(r), services: [{ id: r.service_id }] })));
    render(true);
  }
  addEventListener('hashchange', () => { busyFor = ''; loadBusy().catch(fail); });
  const boot = start;
  start = async () => { const stale = takeRecovery(); await boot(); if (stale) toast(t('This link has expired. Ask for a new one.')); const mineId = session && (owned()[0]?.id || staffMe?.shopId); if (mineId) sessionStorage.setItem('miaadak.owner', mineId); render(); document.querySelector('.demo')?.remove(); loadBusy().catch(fail); };

  /* ---------- صور المكان: الملف في التخزين، وسطر ليه في shop_photos ---------- */
  async function storage(path, method, body) {
    if (session.expires_at * 1000 < Date.now() + 60000) await refresh();
    const r = await fetch(`${CLOUD.url}/storage/v1/object/shop-photos/${path}`, { method, body, headers: { apikey: CLOUD.key, authorization: 'Bearer ' + session.access_token, ...(body ? { 'content-type': 'image/jpeg' } : {}) } });
    if (!r.ok) throw new Error(r.status);
  }
  addPhoto = async (s, file) => {
    const blob = await (await fetch(await shrink(file, 1280, .8))).blob(), id = uid(), path = `${s.id}/${uid()}.jpg`;
    await storage(path, 'POST', blob);
    await rest('shop_photos', { method: 'POST', body: { id, shop_id: s.id, path } }).catch(async e => { await storage(path, 'DELETE').catch(() => {}); throw e; });
    (s.photos ||= []).push({ id, path, url: `${CLOUD.url}/storage/v1/object/public/shop-photos/${path}` });
  };
  removePhoto = async (s, id) => {
    const p = s.photos.find(x => x.id === id);
    if (!p) return;
    await storage(p.path, 'DELETE');
    await rest(`shop_photos?id=eq.${id}`, { method: 'DELETE' });
    s.photos = s.photos.filter(x => x.id !== id);
  };

  /* ---------- الملاحظات والانتظار والزيارات ---------- */
  sendFeedback = (body, contact) => rpc('send_feedback', { p_body: body, p_contact: contact });
  joinWaitlist = (s, day, name, phone) => rpc('join_waitlist', { p_shop: s.id, p_day: day, p_name: name, p_phone: phone });
  removeWait = async (s, id) => { await rest(`waitlist?id=eq.${id}`, { method: 'DELETE' }); s.waitlist = s.waitlist.filter(w => w.id !== id); };
  countView = s => { if (!owned().includes(s)) rpc('count_view', { p_shop: s.id }, !!session).catch(() => {}); };
  ACT['del-feedback'] = el => { if (confirm(t('Delete this note?'))) manage('feedback?id=eq.' + el.dataset.id, { method: 'DELETE' }); };

  gameCards = () => extrasReady ? rpc('game_cards', {}) : Promise.resolve([]);

  /* ---------- التحقق من صاحب المكان: البطاقة بتتحفظ في مكان خاص ---------- */
  const MISSING = { shop_name: 'Business name (3 letters or more)', phone: 'A valid mobile number for the business', address: 'The full address', services: 'At least one service with a price',
    full_name: 'Your three-part name as on the ID', id_number: 'A correct national ID number (age 18 or more)', id_used: 'This ID is already used by another account', id_photo: 'Clear photos of both sides of the ID card', mobile: 'A valid mobile number for you', location: 'Your place on the map', photos: 'At least two photos of your place',
    blocked: 'This account was suspended. Send us a note from the bottom of the page.' };
  async function idFile(path, method, body) {
    if (session.expires_at * 1000 < Date.now() + 60000) await refresh();
    const r = await fetch(`${CLOUD.url}/storage/v1/object/${method === 'GET' ? 'authenticated/' : ''}id-cards/${path}`, { method, body, headers: { apikey: CLOUD.key, authorization: 'Bearer ' + session.access_token, ...(body ? { 'content-type': 'image/jpeg' } : {}) } });
    if (!r.ok) throw new Error(r.status);
    return r;
  }
  ACT.verify = () => { const s = me(); modal(`<h2>${t('Verify my place')}</h2><form data-form="verify">
    <label>${t('Address')}<input name="address" maxlength="100" required value="${esc(s.address)}"></label>
    ${field('Your three-part name as on the ID', 'name="full" maxlength="80" required autocomplete="name"')}
    ${field('Your mobile number', `name="mobile" type="tel" inputmode="tel" dir="ltr" maxlength="15" required autocomplete="tel" value="${esc(s.phone)}"`)}
    ${field('National ID number', 'name="nid" inputmode="numeric" dir="ltr" maxlength="14" required autocomplete="off"')}
    ${field('ID card: front', 'name="card" type="file" accept="image/*" required')}
    ${field('ID card: back', 'name="back" type="file" accept="image/*" required')}
    ${s.lat == null ? `<p><button type="button" class="btn line" data-act="verify-locate">${icon('pin')} ${t('Use my current location')}</button> <span class="mut">${t('Press it while you are at your place.')}</span></p>` : `<p class="good">${t('Location set')} ✓</p>`}
    ${(s.photos?.length || 0) < 2 ? field('Photos of your place (at least 2)', 'name="photos" type="file" accept="image/*" multiple') : ''}
    <label class="check"><span><input type="checkbox" name="agree" required> ${t('These details are mine and correct, and I agree to them being kept for verification.')}</span></label>
    <ul class="missing bad-t"></ul><button class="btn acc">${t('Send')}</button></form>`); };
  ACT['verify-locate'] = el => navigator.geolocation?.getCurrentPosition(async pos => {
    const s = me(), at = { lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) };
    try { await rest('shops?id=eq.' + s.id, { method: 'PATCH', body: at }); Object.assign(s, at); snapshot(); el.parentElement.innerHTML = `<span class="good">${t('Location set')} ✓</span>`; }
    catch (e) { fail(e); }
  }, () => toast(t('Could not get your location, allow it in your browser')), { enableHighAccuracy: true, timeout: 15000 });
  let verifying = false;
  FORM.verify = async f => {
    const s = me(), files = [f.elements.card.files[0], f.elements.back.files[0]], list = f.querySelector('.missing');
    if (verifying || !files[0] || !files[1] || !f.elements.agree.checked) return;
    verifying = true; list.innerHTML = '';
    try {
      const address = f.elements.address.value.trim();
      if (address !== s.address) { await rest('shops?id=eq.' + s.id, { method: 'PATCH', body: { address } }); s.address = address; snapshot(); }
      for (const file of [...(f.elements.photos?.files || [])].slice(0, PHOTO_MAX - (s.photos?.length || 0))) await addPhoto(s, file);
      const paths = [];
      for (const file of files) {
        const img = await createImageBitmap(file), small = Math.max(img.width, img.height) < 600; img.close();
        if (small) { list.innerHTML = `<li>${t(MISSING.id_photo)}</li>`; return; }
      }
      for (const file of files) {
        const blob = await (await fetch(await shrink(file, 1600, .85))).blob(), path = `${session.user.id}/${uid()}.jpg`;
        await idFile(path, 'POST', blob); paths.push(path);
      }
      const missing = await rpc('submit_verification', { p_shop: s.id, p_name: f.elements.full.value.trim(), p_id: digits(f.elements.nid.value).replace(/\s/g, ''), p_path: paths[0], p_back: paths[1], p_mobile: digits(f.elements.mobile.value).replace(/\s/g, '') }, true);
      if (missing.length) list.innerHTML = missing.map(k => `<li>${t(MISSING[k] || k)}</li>`).join('');
      else { await pull(); closeModal(); render(); toast(t('Approved! Your place is now visible to clients')); }
    } catch (e) { fail(e); } finally { verifying = false; }
  };
  ACT['see-id'] = async el => {
    try { const url = URL.createObjectURL(await (await idFile(el.dataset.v, 'GET')).blob()); modal(`<img class="big-photo" src="${url}" alt="">`); }
    catch (e) { fail(e); }
  };

  sendReport = (id, reason, body) => rpc('report_shop', { p_shop: id, p_reason: reason, p_body: body });
  ACT['del-report'] = el => { if (confirm(t('Delete this report?'))) manage('reports?id=eq.' + el.dataset.id, { method: 'DELETE' }); };

  /* ---------- حجز العميل ---------- */
  findCoupon = async (s, code) => await rpc('check_coupon', { p_shop: s.id, p_code: code }) || 0;
  let sending = false;
  async function booked(r, s, data) {
    mine.list.unshift({ deposit: wiz.pay && !owned().some(o => o.id === s.id) ? depositDue(s, data.total, data.phone) : 0, id: r.booking_id, token: r.token, code: r.booking_id.slice(-5).toUpperCase(), shopId: s.id, status: 'booked', ...data }); persist();
    const code = couponsReady && couponCode(wiz.coupon);
    if (code) {
      const off = await rpc('apply_coupon', { p_id: r.booking_id, p_token: r.token, p_code: code }).catch(() => null);
      if (off) { mine.list[0].total = discounted(mine.list[0].total, off); persist(); } else toast(t('This code is not valid'));
    }
    await pull(); busyFor = ''; wiz = null; location.hash = '#/ok/' + r.booking_id;
  }
  FORM.other = async f => {
    const s = shopById(wiz.shopId), daily = modeOf(s) === 'daily';
    const name = f.elements.name.value.trim(), phone = normPhone(f.elements.phone.value, s.country);
    const note = (wiz.note || '').trim(), way = f.elements.pay.value, ref = (wiz.ref || '').trim();
    if (!name) return toast(t('Enter your name'));
    if (!countryOf(s).phone.test(phone)) return toast(t('That mobile number is not valid'));
    const trip0 = s.trips.find(v => v.id === wiz.pick), x0 = s.services.find(v => v.id === (daily ? wiz.pick : trip0?.serviceId));
    const total = !x0 ? 0 : daily ? (x0.price + addonSum(s, x0)) * wiz.days : (trip0.price + addonSum(s, x0)) * wiz.seats;
    if (needDeposit(s, total, phone, way)) return;
    if (way && !ref) return toast(t('Enter the transfer reference'));
    const trip = s.trips.find(v => v.id === wiz.pick), x = s.services.find(v => v.id === (daily ? wiz.pick : trip?.serviceId));
    if (!x || sending) return;
    sending = true;
    const picked = pickedAddons(s, x), common = { ...(addonsReady ? { p_extras: picked.map(v => v.id) } : {}), p_name: name, p_phone: phone, p_note: note, p_prepay_method: way || null, p_prepay_ref: way ? ref : null };
    try {
      const [r] = daily ? await rpc('create_stay', { p_shop: s.id, p_service: x.id, p_date: wiz.date, p_days: wiz.days, ...common }, !!session)
        : await rpc('create_seats', { p_trip: trip.id, p_seats: wiz.seats, ...common }, !!session);
      await booked(r, s, daily ? { date: wiz.date, start: toMin(s.open), days: wiz.days, dur: wiz.days * 1440, services: [x, ...picked].map(v => ({ ...v })), total, name, phone }
        : { date: trip.date, start: toMin(trip.time), dur: 60, tripId: trip.id, seats: wiz.seats, services: [x, ...picked].map(v => ({ ...v })), total, name, phone });
    } catch (e) { if (String(e.message).includes('deposit_required')) wiz.flagged = true; fail(e); await loadBusy(true).catch(() => {}); render(true); } finally { sending = false; }
  };
  FORM.book = async f => {
    const s = shopById(wiz.shopId), tot = wizTotals(s);
    if (wiz.moveId) return moveBooking(s);
    const name = f.elements.name.value.trim(), phone = normPhone(f.elements.phone.value, s.country);
    const address = (wiz.address || '').trim(), note = (wiz.note || '').trim(), way = f.elements.pay.value, ref = (wiz.ref || '').trim();
    if (!name) return toast(t('Enter your name'));
    if (!countryOf(s).phone.test(phone)) return toast(t('That mobile number is not valid'));
    if (!tot.dur || wiz.start === null) return toast(t('Pick a service and a time'));
    if (typeOf(s).visit && !address) return toast(t('Enter your address'));
    if (needDeposit(s, tot.total, phone, way)) return;
    if (way && !ref) return toast(t('Enter the transfer reference'));
    if (typeOf(s).needNote && !note) return toast(t('Fill in the drop-off details'));
    const slot = slots(s, wiz.barberId, wiz.date, tot.dur).find(x => x.start === wiz.start);
    if (!slot || sending) return;
    sending = true;
    try {
      const [r] = await rpc('create_booking', { p_shop: s.id, p_barber: slot.barberId, p_start: toUtc(wiz.date, wiz.start, countryOf(s).tz), p_services: tot.sv.map(x => x.id), p_name: name, p_phone: phone,
        p_prepay_method: way || null, p_prepay_ref: way ? ref : null, p_note: withAsked(note), p_address: address }, !!session);
      await booked(r, s, { barberId: slot.barberId, date: wiz.date, start: wiz.start, dur: tot.dur, services: tot.sv.map(x => ({ ...x })), total: tot.total, name, phone });
    } catch (e) { if (String(e.message).includes('deposit_required')) wiz.flagged = true; fail(e); await loadBusy(true).catch(() => {}); render(true); } finally { sending = false; }
  };
  ACT.cancel = async el => {
    const b = mine.list.find(x => x.id === el.dataset.id);
    if (!b || !confirm(t('Cancel this booking?'))) return;
    try {
      const ok = await rpc('cancel_booking', { p_id: b.id, p_token: b.token });
      if (!ok) return toast(t('This booking can no longer be cancelled here'));
      b.status = 'cancelled'; const x = db.bookings.find(v => v.id === b.id); if (x) x.status = 'cancelled'; persist(); render();
    } catch (e) { fail(e); }
  };
  /* تغيير الميعاد والخدمات: نفس الحجز (update-12.sql، ولو لسه: الميعاد بس من update-11.sql) */
  async function moveBooking(s) {
    const b = mine.list.find(x => x.id === wiz.moveId), tot = wizTotals(s), slot = slots(s, wiz.barberId, wiz.date, tot.dur, wiz.moveId).find(x => x.start === wiz.start);
    if (!b || !slot || !tot.dur || sending) return;
    const ids = tot.sv.map(x => x.id).sort().join(), changed = ids !== b.services.map(x => x.id || s.services.find(v => v.name === x.name)?.id).sort().join();
    if (!editsReady && (changed || wiz.custom?.length)) return toast(t('Only the time can be changed here for now'));
    sending = true;
    const at = { p_id: b.id, p_token: b.token, p_barber: slot.barberId, p_start: toUtc(wiz.date, wiz.start, countryOf(s).tz) }, note = wiz.custom?.length ? movedNote(b.note) : null;
    try {
      const ok = await (editsReady ? rpc('change_booking', { ...at, p_services: changed ? tot.sv.map(x => x.id) : null, p_note: note }) : rpc('move_booking', at));
      if (!ok) return toast(t('This booking can no longer be changed here'));
      const next = { barberId: slot.barberId, date: wiz.date, start: wiz.start, ...(changed ? movedServices(b, tot) : {}), ...(note ? { note } : {}) };
      Object.assign(b, next); Object.assign(db.bookings.find(x => x.id === b.id) || {}, next); persist();
      wiz = null; location.hash = '#/ok/' + b.id;
    } catch (e) { fail(e); await loadBusy(true).catch(() => {}); render(true); } finally { sending = false; }
  }
  FORM.review = async f => {
    const b = mine.list.find(x => x.id === f.dataset.id);
    if (!b?.token) return;
    try {
      await rpc('add_review', { p_id: b.id, p_token: b.token, p_stars: +f.elements.stars.value, p_body: f.elements.text.value.trim() });
      await pull(); closeModal(); render(); toast(t('Thanks for your review'));
    } catch (e) { fail(e); }
  };

  /* ---------- الإدارة: مراجعة الأماكن والتقييمات ---------- */
  ROUTES.admin = () => {
    if (!admin) return `<div class="card"><p>${t('This page is for the site manager.')}</p><a class="btn" href="#/owner">${t('Sign in')}</a></div>`;
    const waiting = db.shops.filter(s => !s.approved), live = db.shops.filter(s => s.approved);
    const card = s => `<div class="card"><div class="row between"><b>${esc(s.name)}</b><span class="mut">${t(typeOf(s).label)}</span></div>
      <p class="mut">${where(s)}${s.address ? ' · ' + esc(s.address) : ''}</p><p><a href="tel:${esc(s.phone)}" dir="ltr">${esc(s.phone)}</a></p>
      <p class="mut">${s.services.map(x => `${esc(x.name)} (${money(x.price, s)})`).join(' · ')}</p>
      <div class="thumbs">${s.photos.map(p => `<figure><img src="${esc(p.url)}" alt="" loading="lazy"><button class="btn bad sm" data-act="drop-photo" data-id="${esc(s.id)}" data-v="${esc(p.id)}">${t('Delete')}</button></figure>`).join('')}</div>
      ${(db.checks || []).filter(v => v.shop_id === s.id).map(v => `<p class="mut">${esc(v.full_name)} · <bdi>${esc(v.id_number)}</bdi> · <a href="tel:${esc(v.mobile)}"><bdi>${esc(v.mobile)}</bdi></a></p><p class="row"><button class="btn line sm" data-act="see-id" data-v="${esc(v.id_path)}">${t('See the ID card')}</button><button class="btn line sm" data-act="see-id" data-v="${esc(v.id_back_path)}">${t('See the back')}</button></p>`).join('')}
      <button class="btn sm ${s.approved ? 'bad' : 'acc'}" data-act="approve" data-v="${s.approved ? '' : '1'}" data-id="${esc(s.id)}">${t(s.approved ? 'Suspend' : 'Approve')}</button></div>`;
    return `<h1>${t('Site management')}</h1><div class="stats">${stat(t('Waiting for review'), waiting.length)}${stat(t('Live places'), live.length)}${stat(t('Reviews'), db.reviews.length)}</div>
      <h2>${t('Waiting for review')}</h2>${waiting.map(card).join('') || `<div class="card">${t('Nothing waiting.')}</div>`}
      <h2>${t('Live places')}</h2>${live.map(card).join('')}
      <h2>${t('Reports')}</h2>${(db.reports || []).slice(-30).reverse().map(x => { const s = shopById(x.shop_id); return `<div class="card"><b>${esc(s?.name || '')}</b> <span class="tag">${t(REPORT_REASONS[x.reason])}</span><p>${esc(x.body)}</p>
        <div class="row">${s?.approved ? `<button class="btn bad sm" data-act="approve" data-v="" data-id="${esc(s.id)}">${t('Suspend')}</button>` : ''}<button class="btn line sm" data-act="del-report" data-id="${esc(x.id)}">${t('Delete')}</button></div></div>`; }).join('') || `<div class="card">${t('No reports.')}</div>`}
      <h2>${t('Feedback')}</h2>${(db.feedback || []).slice(-30).reverse().map(x => `<div class="card"><p>${esc(x.body)}</p><p class="mut"><bdi>${esc(x.contact)}</bdi> ${esc(x.created_at.slice(0, 10))}</p><button class="btn bad sm" data-act="del-feedback" data-id="${esc(x.id)}">${t('Delete')}</button></div>`).join('') || `<div class="card">${t('No notes yet.')}</div>`}
      <h2>${t('Reviews')}</h2>${db.reviews.slice(-30).reverse().map(r => `<div class="card"><b>${esc(r.name)}</b> ${'★'.repeat(r.stars)} <span class="mut">${esc(shopById(r.shopId)?.name || '')}</span><p>${esc(r.text)}</p><button class="btn bad sm" data-act="del-review" data-id="${esc(r.id)}">${t('Delete')}</button></div>`).join('')}`;
  };
  const manage = async (path, o) => { try { await rest(path, o); await pull(); render(true); } catch (e) { fail(e); } };
  ACT.approve = el => manage('shops?id=eq.' + el.dataset.id, { method: 'PATCH', body: { approved: !!el.dataset.v } });
  ACT['del-review'] = el => { if (confirm(t('Delete this review?'))) manage('reviews?booking_id=eq.' + el.dataset.id, { method: 'DELETE' }); };
  ACT['drop-photo'] = el => { if (confirm(t('Delete this photo?'))) removePhoto(shopById(el.dataset.id), el.dataset.v).then(() => render(true)).catch(fail); };
  const basePage = ownerPage;
  ownerPage = tab => {
    const html = basePage(tab), s = staffMe ? null : owned().find(x => x.id === me()?.id) || owned()[0];
    return (admin ? `<p class="row"><a class="btn sm" href="#/admin">${t('Site management')}</a></p>` : '')
      + (s && !s.approved ? `<div class="card notice">${verifyReady ? `<p>${t('Verify your place to show it to clients. Approval is instant when everything is complete.')}</p><button class="btn acc" data-act="verify">${t('Verify my place')}</button>` : t('Your place is under review. It will appear to clients once approved.')}</div>` : '') + html;
  };

  /* ---------- حساب صاحب النشاط ---------- */
  const enter = () => { const id = owned()[0]?.id || staffMe?.shopId; if (id) sessionStorage.setItem('miaadak.owner', id); else sessionStorage.removeItem('miaadak.owner'); };
  addStaffMember = async (s, data) => { await rest('staff', { method: 'POST', body: { id: uid(), shop_id: s.id, name: data.name, barber_id: data.barberId || null, code: newCode(), ...(data.role && rolesReady ? { role: data.role } : {}) } }).catch(fail); await pull(); };
  removeStaffMember = async id => { await rest(`staff?id=eq.${id}`, { method: 'DELETE' }).catch(fail); await pull(); };
  joinWithCode = async code => {
    if (!session) { toast(t('Create your account first, then write the code')); return false; }
    const ok = await rpc('join_staff', { p_code: code }, true).catch(() => false);
    if (ok) { await pull(); enter(); }
    return ok;
  };
  addBranch = async (s, data) => {
    const b = await makeShop({ ...data, pin: uid(), phone: s.phone, country: s.country, type: s.type, barbers: [t('Me')] });
    Object.assign(b, { owner: session.user.id, approved: false }); delete b.pin;
    b.services = s.services.map(x => ({ ...x, id: uid(), addonOf: '' }));
    db.shops.push(b); save(); await queue; return b;
  };
  sendSurvey = (shopId, bookingId, d) => rpc('add_survey', { p_booking: bookingId, p_score: d.score, p_again: d.again, p_note: d.note }).catch(e => { fail(e); return false; });
  const demoAuth = authPage;
  authPage = () => {
    const account = `${field('Email', 'name="email" type="email" dir="ltr" required autocomplete="email"')}${field('Password', 'name="password" type="password" minlength="6" required')}`;
    if (session) return demoAuth().replace(/^[\s\S]*?<div class="card"><h2>[^<]*<\/h2><form data-form="register">/, `<div class="card"><button class="btn line sm" data-act="logout">${t('Sign out')}</button><h2>${t('Register your shop for free')}</h2><form data-form="register">`)
      .replace(/<label>[^<]*<input name="pin"[^>]*><\/label>/, '');
    return `<div class="card"><h2>${t('Owner sign in')}</h2><form data-form="login">${account}<button class="btn">${t('Sign in')}</button><button type="button" class="btn line sm" data-act="forgot">${t('Forgot your password?')}</button></form></div>
      <div class="card"><h2>${t('New here? Create an account')}</h2><form data-form="signup">${account}<button class="btn acc">${t('Create account')}</button></form></div>
      <p class="mut">${t('Work at a place? Create your account, then write the join code.')}</p>`;
  };
  async function signIn(f, path) {
    try {
      const r = await call(path, { method: 'POST', auth: false, body: { email: f.elements.email.value.trim(), password: f.elements.password.value } });
      if (!r.access_token) return toast(t('Confirm your email first'));
      session = r; persist(); await pull(); enter(); render();
    } catch (e) { fail(e); }
  }
  FORM.login = f => signIn(f, '/auth/v1/token?grant_type=password');
  ACT.forgot = async el => {
    const email = el.form.elements.email.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast(t('Write your email first'));
    try {
      await call('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname + (urlFlags.has('cloud') ? '?cloud=1' : '')), { method: 'POST', auth: false, body: { email } });
      toast(t('If this email has an account, a reset link is on its way'));
    } catch (e) { toast(t('Could not send the email now, try again later')); }
  };
  /* رابط الإيميل بيرجع للموقع ومعاه رمز في العنوان: بنمسحه من العنوان وبنطلب كلمة سر جديدة */
  let recovery = null;
  const takeRecovery = () => {
    const q = new URLSearchParams(location.hash.slice(1));
    if (q.get('error_description')) { history.replaceState(null, '', location.pathname + location.search + '#/owner'); return 'expired'; }
    if (q.get('type') !== 'recovery' || !q.get('access_token')) return null;
    recovery = q.get('access_token');
    history.replaceState(null, '', location.pathname + location.search + '#/password');
    return null;
  };
  ROUTES.password = () => recovery ? `<div class="card"><h2>${t('Choose a new password')}</h2><form data-form="newpass">${field('New password', 'name="password" type="password" minlength="6" required autocomplete="new-password"')}<button class="btn">${t('Save')}</button></form></div>`
    : `<div class="card"><p>${t('This link has expired. Ask for a new one.')}</p><a class="btn" href="#/owner">${t('Sign in')}</a></div>`;
  FORM.newpass = async f => {
    const r = await fetch(CLOUD.url + '/auth/v1/user', { method: 'PUT', headers: { apikey: CLOUD.key, authorization: 'Bearer ' + recovery, 'content-type': 'application/json' }, body: JSON.stringify({ password: f.elements.password.value }) }).catch(() => null);
    if (!r?.ok) return toast(t('Could not save the password. Ask for a new link.'));
    recovery = null; location.hash = '#/owner'; toast(t('Password changed, sign in with it'));
  };
  FORM.signup = f => signIn(f, '/auth/v1/signup');
  FORM.register = async f => {
    const el = f.elements, country = el.country?.value || DEFAULT_COUNTRY, type = el.type?.value || 'barber';
    const name = el.name.value.trim(), phone = normPhone(el.phone.value, country);
    if (!name || !COUNTRIES[country].phone.test(phone)) return toast(t('Enter a shop name and a valid mobile number'));
    const s = await makeShop({ name, phone, pin: uid(), country, type, gov: el.gov.value, city: el.city.value, address: el.address.value.trim(), barbers: [t('Me')] });
    Object.assign(s, { owner: session.user.id }); delete s.pin;
    if (el.lat.value) Object.assign(s, { lat: +el.lat.value, lng: +el.lng.value });
    db.shops.push(s); sessionStorage.setItem('miaadak.owner', s.id); save(); await queue;
    history.replaceState(null, '', '#/owner/settings'); render(); toast(t('Shop created. Check your prices and team'));
  };
  ACT.logout = () => { session = null; persist(); sessionStorage.removeItem('miaadak.owner'); pull().then(() => render()); };
  /* النسخ الاحتياطي من الجهاز للنسخة التجريبية بس */
  const demoSettings = PAGES.settings;
  PAGES.settings = s => demoSettings(s).replace(/<div class="card"><h3>[^<]*<\/h3><p class="mut">[^<]*<\/p><div class="row"><button class="btn sm" data-act="backup">[\s\S]*?<\/div><\/div>/, '');
  /* كل نص دقيقة وصاحب النشاط فاتح لوحته: لو فيه حجز جديد بننبهه */
  const told = new Set();
  async function watch() {
    const s = session && owned()[0];
    if (!s || !location.hash.startsWith('#/owner') || document.querySelector('#modal').open) return;
    const rows = await rest(`bookings?shop_id=eq.${s.id}&select=id,client_name,status&order=created_at.desc&limit=20`);
    const fresh = rows.filter(r => r.status === 'booked' && !told.has(r.id) && !db.bookings.some(b => b.id === r.id));
    fresh.forEach(r => told.add(r.id));
    const today = location.hash.startsWith('#/owner/today');
    if (fresh.length || today) await (queue = queue.then(pull));
    if (today) render(true);
    if (fresh.length) announce(fresh.map(r => ({ name: r.client_name })));
  }
  setInterval(() => watch().catch(() => {}), 30000);
})();
