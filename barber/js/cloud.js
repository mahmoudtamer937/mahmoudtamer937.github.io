/* الربط بـ Supabase. بيتفعل بـ ?cloud=1 (والعادي لسه نسخة تجريبية على الجهاز).
   الفكرة: db يفضل نسخة محلية، وأي تغيير من صاحب النشاط بيتبعت للقاعدة بمقارنته بآخر نسخة وصلت منها.
   حجز العميل بيروح بدالة create_booking. المرحلة دي: الأنشطة اللي بتتحجز بالساعة بس. */
const CLOUD = window.CLOUD_OVERRIDE || { url: 'https://lqsnbtgwiomkbjpgdxav.supabase.co', key: 'sb_publishable_1ClXMiQ60aiZz76f_OjLIA_EXaB6Z-D' }; // المفتاح العام، آمن في المتصفح
const cloudOn = new URLSearchParams(location.search).get('cloud') === '1';

if (cloudOn) (() => {
  const LS = 'bookvo.cloud';
  let geo = false, session = null, snap = {}, mine = { list: [], favs: [] }, queue = Promise.resolve();
  try { const x = JSON.parse(localStorage.getItem(LS)); session = x?.session || null; mine = x?.mine || mine; } catch (e) { /* أول مرة */ }
  const persist = () => { try { localStorage.setItem(LS, JSON.stringify({ session, mine })); } catch (e) { /* التخزين مقفول */ } };
  uid = () => crypto.randomUUID();
  Object.values(TYPES).forEach(x => { if (x.mode) x.live = false; });

  /* ---------- الاتصال ---------- */
  async function call(path, { method = 'GET', body, auth = true, prefer } = {}) {
    if (auth && session && session.expires_at * 1000 < Date.now() + 60000) await refresh();
    const headers = { apikey: CLOUD.key, 'content-type': 'application/json' };
    if (auth && session) headers.authorization = 'Bearer ' + session.access_token;
    if (prefer) headers.prefer = prefer;
    const r = await fetch(CLOUD.url + path, { method, headers, body: body && JSON.stringify(body) });
    const text = await r.text(), data = text ? JSON.parse(text) : null;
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
    'at least 6': 'Password must be at least 6 characters'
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
    step: TYPES[r.type]?.step || 15, offDays: r.off_days, loyalty: r.loyalty, pay: { instapay: r.instapay, wallet: r.wallet }, demo: false, trips: [], owner: r.owner_id, lat: r.lat ?? null, lng: r.lng ?? null,
    barbers: (r.barbers || []).map(b => ({ id: b.id, name: b.name, commission: +b.commission, active: b.active })),
    services: (r.services || []).filter(x => x.active).map(x => ({ id: x.id, name: x.name, dur: x.minutes, price: +x.price, qty: x.qty })) });
  const bookingIn = (r, s) => ({ id: r.id, code: r.id.slice(-5).toUpperCase(), shopId: r.shop_id, barberId: r.barber_id, ...fromRange(r.during, s), services: r.services.map(x => ({ ...x, dur: x.minutes })), total: +r.total,
    name: r.client_name, phone: r.client_phone, status: r.status, note: r.note, address: r.address, r24: !!r.reminded_day_at, r2: !!r.reminded_2h_at,
    prepay: r.prepay_method ? { method: r.prepay_method, ref: r.prepay_ref, amount: +r.total } : null,
    pay: r.paid_on ? { method: r.pay_method, discount: +r.discount, tip: +r.tip, commission: +r.commission, date: r.paid_on } : undefined });

  /* كل جدول: الصفوف المحلية لمحل صاحب الحساب بشكل صفوف القاعدة */
  const TABLES = {
    shops: s => [{ id: s.id, type: s.type, country: s.country, name: s.name, gov: s.gov, city: s.city, address: s.address, phone: s.phone, opens: s.open, closes: s.close, off_days: s.offDays, loyalty: s.loyalty, instapay: s.pay.instapay, wallet: s.pay.wallet, ...(geo ? { lat: s.lat ?? null, lng: s.lng ?? null } : {}) }],
    barbers: s => s.barbers.map(b => ({ id: b.id, shop_id: s.id, name: b.name, commission: b.commission, active: b.active })),
    services: s => s.services.map(x => ({ id: x.id, shop_id: s.id, name: x.name, minutes: x.dur, price: x.price, active: true })),
    products: s => db.products.filter(p => p.shopId === s.id).map(p => ({ id: p.id, shop_id: s.id, name: p.name, price: p.price, cost: p.cost, qty: p.qty })),
    bookings: s => db.bookings.filter(b => b.shopId === s.id && !b.busy).map(b => ({ id: b.id, shop_id: s.id, barber_id: b.barberId, client_name: b.name, client_phone: b.phone, during: range(b, s),
      services: b.services.map(x => ({ name: x.name, price: x.price, minutes: x.dur })), total: b.total, status: b.status, note: b.note || '', address: b.address || '',
      pay_method: b.pay?.method ?? null, discount: b.pay?.discount || 0, tip: b.pay?.tip || 0, commission: b.pay?.commission ?? null, paid_on: b.pay?.date ?? null, r24: !!b.r24, r2: !!b.r2 })),
    moves: s => [...db.moves.filter(m => m.shopId === s.id).map(m => ({ id: m.id, shop_id: s.id, day: m.date, type: m.type, amount: m.amount, method: 'cash', barber_id: m.barberId || null, product_id: null, qty: null, note: m.note })),
      ...db.sales.filter(x => x.shopId === s.id).map(x => ({ id: x.id, shop_id: s.id, day: x.date, type: 'sale', amount: x.amount, method: x.method, barber_id: null, product_id: x.productId, qty: x.qty, note: '' }))],
    daily_closes: s => Object.entries(db.closes).filter(([k]) => k.startsWith(s.id + '|')).map(([k, c]) => { const day = k.split('|')[1];
      return { id: day, shop_id: s.id, day, opening: c.opening, counted: c.counted, expected: Math.round((c.counted - c.diff) * 100) / 100, note: c.note, locked: c.locked, reopened: c.reopened || 0 }; })
  };
  const owned = () => db.shops.filter(s => session && s.owner === session.user.id);
  const snapshot = () => { snap = {}; for (const s of owned()) for (const k in TABLES) for (const row of TABLES[k](s)) snap[`${k}|${s.id}|${row.id}`] = JSON.stringify(row); };
  /* r24/r2 أعمدة وقت في القاعدة */
  const wire = (table, row, old) => {
    const x = { ...row };
    if (table === 'bookings') { for (const [k, col] of [['r24', 'reminded_day_at'], ['r2', 'reminded_2h_at']]) { if (x[k] && !old?.[k]) x[col] = new Date().toISOString(); delete x[k]; } }
    if (table === 'daily_closes') delete x.id;
    return x;
  };
  async function push() {
    const seen = new Set(), ops = [];
    for (const s of owned()) for (const table in TABLES) for (const row of TABLES[table](s)) {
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
      delete snap[key];
    }
  }
  save = () => {
    mine.favs = db.favs; mine.remind = db.remind; mine.sent = db.sent; persist();
    queue = queue.then(push).catch(async e => { fail(e); await pull(); render(true); }); // القاعدة هي المرجع لو فشل الحفظ
  };

  /* ---------- التحميل ---------- */
  async function pull() {
    // ملف update-1.sql ممكن لسه ماتشغلش على القاعدة: ساعتها الخريطة والدليفري بيستنوا
    geo = await rest('shops?select=lat&limit=1', { auth: false }).then(() => true, () => false);
    TYPES.delivery.live = (await rest('business_types?select=code', { auth: false })).some(x => x.code === 'delivery');
    const [shops, reviews] = await Promise.all([rest('shops?select=*,barbers(*),services(*)&order=created_at', { auth: !!session }), rest('reviews?select=*', { auth: false })]);
    db = { v: 1, shops: shops.map(shopIn), bookings: [], moves: [], sales: [], products: [], reviews: [], closes: {}, mine: mine.list.map(b => b.id), favs: mine.favs, remind: mine.remind, sent: mine.sent };
    db.reviews = reviews.map(r => ({ id: r.booking_id, bookingId: r.booking_id, shopId: mine.list.find(b => b.id === r.booking_id)?.shopId, name: '', stars: r.stars, text: r.body }));
    for (const s of owned()) {
      const q = `shop_id=eq.${s.id}`;
      const [bookings, products, moves, closes] = await Promise.all(['bookings', 'products', 'moves', 'daily_closes'].map(x => rest(`${x}?${q}`)));
      db.bookings.push(...bookings.filter(r => r.barber_id).map(r => bookingIn(r, s)));
      db.products.push(...products.map(p => ({ id: p.id, shopId: s.id, name: p.name, price: +p.price, cost: +p.cost, qty: p.qty })));
      for (const m of moves) {
        if (m.type === 'sale') db.sales.push({ id: m.id, shopId: s.id, productId: m.product_id, qty: m.qty, amount: +m.amount, cost: m.qty * (db.products.find(p => p.id === m.product_id)?.cost || 0), method: m.method, date: m.day });
        else db.moves.push({ id: m.id, shopId: s.id, date: m.day, type: m.type, amount: +m.amount, barberId: m.barber_id || '', note: m.note });
      }
      for (const c of closes) db.closes[closeKey(s.id, c.day)] = { opening: +c.opening, counted: +c.counted, diff: Math.round((c.counted - c.expected) * 100) / 100, note: c.note, locked: c.locked, reopened: c.reopened };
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
    if (!s || (!force && busyFor === id) || owned().includes(s)) return;
    busyFor = id;
    const rows = await rpc('busy_times', { p_shop: id, p_from: new Date(Date.now() - 864e5).toISOString(), p_to: new Date(Date.now() + 31 * 864e5).toISOString() });
    db.bookings = db.bookings.filter(b => !b.busy);
    db.bookings.push(...rows.map(r => ({ busy: true, id: uid(), shopId: id, barberId: r.barber_id, status: 'booked', ...fromRange(r.during, s) })));
    render(true);
  }
  addEventListener('hashchange', () => { busyFor = ''; loadBusy().catch(fail); });
  const boot = start;
  start = async () => { await boot(); if (session && owned()[0]) { sessionStorage.setItem('miaadak.owner', owned()[0].id); render(); } document.querySelector('.demo')?.remove(); loadBusy().catch(fail); };

  /* ---------- حجز العميل ---------- */
  let sending = false;
  FORM.book = async f => {
    const s = shopById(wiz.shopId), tot = wizTotals(s);
    const name = f.elements.name.value.trim(), phone = normPhone(f.elements.phone.value, s.country);
    const address = (wiz.address || '').trim(), note = (wiz.note || '').trim(), way = f.elements.pay.value, ref = (wiz.ref || '').trim();
    if (!name) return toast(t('Enter your name'));
    if (!countryOf(s).phone.test(phone)) return toast(t('That mobile number is not valid'));
    if (!tot.dur || wiz.start === null) return toast(t('Pick a service and a time'));
    if (typeOf(s).visit && !address) return toast(t('Enter your address'));
    if (way && !ref) return toast(t('Enter the transfer reference'));
    if (typeOf(s).needNote && !note) return toast(t('Fill in the drop-off details'));
    const slot = slots(s, wiz.barberId, wiz.date, tot.dur).find(x => x.start === wiz.start);
    if (!slot || sending) return;
    sending = true;
    try {
      const [r] = await rpc('create_booking', { p_shop: s.id, p_barber: slot.barberId, p_start: toUtc(wiz.date, wiz.start, countryOf(s).tz), p_services: tot.sv.map(x => x.id), p_name: name, p_phone: phone,
        p_prepay_method: way || null, p_prepay_ref: way ? ref : null, p_note: note, p_address: address });
      const b = { id: r.booking_id, token: r.token, code: r.booking_id.slice(-5).toUpperCase(), shopId: s.id, barberId: slot.barberId, date: wiz.date, start: wiz.start, dur: tot.dur, services: tot.sv.map(x => ({ ...x })), total: tot.total, name, phone, status: 'booked' };
      mine.list.unshift(b); db.mine.unshift(b.id); db.bookings.push({ ...b }); persist(); wiz = null; location.hash = '#/ok/' + b.id;
    } catch (e) { fail(e); await loadBusy(true).catch(() => {}); } finally { sending = false; }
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
  ACT.move = () => toast(t('Cancel this booking and make a new one'));
  ACT.review = () => toast(t('Reviews open soon'));

  /* ---------- حساب صاحب النشاط ---------- */
  const enter = () => { const s = owned()[0]; if (s) sessionStorage.setItem('miaadak.owner', s.id); else sessionStorage.removeItem('miaadak.owner'); };
  const demoAuth = authPage;
  authPage = () => {
    const account = `${field('Email', 'name="email" type="email" dir="ltr" required autocomplete="email"')}${field('Password', 'name="password" type="password" minlength="6" required')}`;
    if (session) return demoAuth().replace(/^[\s\S]*?<div class="card"><h2>[^<]*<\/h2><form data-form="register">/, `<div class="card"><button class="btn line sm" data-act="logout">${t('Sign out')}</button><h2>${t('Register your shop for free')}</h2><form data-form="register">`)
      .replace(/<label>[^<]*<input name="pin"[^>]*><\/label>/, '');
    return `<div class="card"><h2>${t('Owner sign in')}</h2><form data-form="login">${account}<button class="btn">${t('Sign in')}</button></form></div>
      <div class="card"><h2>${t('New here? Create an account')}</h2><form data-form="signup">${account}<button class="btn acc">${t('Create account')}</button></form></div>`;
  };
  async function signIn(f, path) {
    try {
      const r = await call(path, { method: 'POST', auth: false, body: { email: f.elements.email.value.trim(), password: f.elements.password.value } });
      if (!r.access_token) return toast(t('Confirm your email first'));
      session = r; persist(); await pull(); enter(); render();
    } catch (e) { fail(e); }
  }
  FORM.login = f => signIn(f, '/auth/v1/token?grant_type=password');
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
  /* تحديث حجوزات صاحب النشاط كل نص دقيقة */
  setInterval(() => { if (session && location.hash.startsWith('#/owner/today') && !document.querySelector('#modal').open) queue = queue.then(pull).then(() => render(true)).catch(() => {}); }, 30000);
})();
