/* طبقة البيانات. النسخة دي localStorage؛ للتشغيل الفعلي تتبدل بـ Supabase (انظر supabase/schema.sql) */
const KEY = 'miaadak.v1';
let db;

let uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function hashPin(pin, salt) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
let save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { toast(t('Storage is full or blocked, your data was not saved')); }
};

/* ---------- الوقت (بتوقيت الدولة) ---------- */
function now(shop) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: countryOf(shop).tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
const addDays = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const weekday = d => new Date(d + 'T12:00:00Z').getUTCDay();
const dayIndex = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
const toMin = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function hours(shop) {
  const open = toMin(shop.open); let close = toMin(shop.close);
  if (close <= open) close += 1440; // المحل بيقفل بعد نص الليل
  return { open, close };
}
/* يوم الشغل: الساعة 1 بالليل لسه تبع يوم امبارح لو المحل سهران */
function bizToday(shop) {
  const n = now(shop), { close } = hours(shop);
  return close > 1440 && n.min < close - 1440 ? addDays(n.date, -1) : n.date;
}

/* ---------- المواعيد ---------- */
const ACTIVE = ['booked', 'arrived', 'done'];
const overlaps = (a, b, c, d) => a < d && c < b;
function barberFree(shopId, barberId, date, start, dur, ignoreId) {
  const s = dayIndex(date) * 1440 + start;
  return !db.bookings.some(b => b.shopId === shopId && b.barberId === barberId && b.id !== ignoreId && ACTIVE.includes(b.status) &&
    overlaps(s, s + dur, dayIndex(b.date) * 1440 + b.start, dayIndex(b.date) * 1440 + b.start + b.dur));
}
function slots(shop, barberId, date, dur, ignoreId) {
  if (shop.offDays.includes(weekday(date))) return [];
  const { open, close } = hours(shop), n = now(shop);
  const nowAbs = dayIndex(n.date) * 1440 + n.min;
  const barbers = shop.barbers.filter(b => b.active && (!barberId || b.id === barberId));
  const out = [];
  for (let t = open; t + dur <= close; t += shop.step) {
    if (dayIndex(date) * 1440 + t < nowAbs + 10) continue;
    const free = barbers.filter(b => barberFree(shop.id, b.id, date, t, dur, ignoreId));
    if (free.length) out.push({ start: t, barberId: free[0].id });
  }
  return out;
}

/* إيجار بالأيام: كام وحدة فاضية من الخدمة دي طول المدة */
function unitsFree(shop, service, date, days) {
  const mine = db.bookings.filter(b => b.shopId === shop.id && ACTIVE.includes(b.status) && b.services[0].id === service.id && b.days);
  return Math.min(...Array.from({ length: days }, (_, i) => { const d = addDays(date, i); return service.qty - mine.filter(b => d >= b.date && d < addDays(b.date, b.days)).length; }));
}
const seatsLeft = (shop, trip) => trip.seats - sum(db.bookings.filter(b => b.shopId === shop.id && b.tripId === trip.id && ACTIVE.includes(b.status)), b => b.seats);
/* كام دقيقة فاضل على الميعاد */
const minutesLeft = (b, shop) => { const n = now(shop); return dayIndex(b.date) * 1440 + b.start - dayIndex(n.date) * 1440 - n.min; };
/* أي تذكير مستحق دلوقتي: قبلها بيوم أو بساعتين */
function dueReminder(b, shop) {
  const left = minutesLeft(b, shop);
  if (b.status !== 'booked' || left <= 0 || left > 1440) return null;
  const key = left <= 120 ? 'r2' : 'r24';
  return b[key] ? null : key;
}

/* ---------- الحسابات ---------- */
const net = b => Math.max(0, b.total - (b.pay?.discount || 0));
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const inRange = (d, from, to) => d >= from && d <= to;
function ledger(shopId, from, to) {
  const paid = db.bookings.filter(b => b.shopId === shopId && b.status === 'done' && b.pay && inRange(b.pay.date, from, to));
  const sales = db.sales.filter(s => s.shopId === shopId && inRange(s.date, from, to));
  const moves = db.moves.filter(m => m.shopId === shopId && inRange(m.date, from, to));
  const type = t => sum(moves.filter(m => m.type === t), m => m.amount);
  const methods = {};
  paid.forEach(b => methods[b.pay.method] = (methods[b.pay.method] || 0) + net(b) + b.pay.tip);
  sales.forEach(s => methods[s.method] = (methods[s.method] || 0) + s.amount);
  return {
    paid, sales, moves, methods,
    services: sum(paid, net), tips: sum(paid, b => b.pay.tip), discounts: sum(paid, b => b.pay.discount),
    products: sum(sales, s => s.amount), productCost: sum(sales, s => s.cost),
    expenses: type('expense'), advances: type('advance'), payouts: type('payout'),
    cashIn: methods.cash || 0, cashOut: sum(moves, m => m.amount)
  };
}
/* كشف حساب الحلاق: المستحق = العمولة + البقشيش - السلف - المدفوع */
function barberStatement(shop, from, to) {
  const l = ledger(shop.id, from, to);
  return shop.barbers.map(br => {
    const mine = l.paid.filter(b => b.barberId === br.id);
    const moves = l.moves.filter(m => m.barberId === br.id);
    const revenue = sum(mine, net), tips = sum(mine, b => b.pay.tip);
    const commission = Math.round(sum(mine, b => net(b) * (b.pay.commission ?? br.commission) / 100));
    const advances = sum(moves.filter(m => m.type === 'advance'), m => m.amount);
    const payouts = sum(moves.filter(m => m.type === 'payout'), m => m.amount);
    return { barber: br, clients: mine.length, revenue, tips, commission, advances, payouts, due: commission + tips - advances - payouts };
  });
}
const closeKey = (shopId, date) => shopId + '|' + date;
const isClosed = (shopId, date) => !!db.closes[closeKey(shopId, date)]?.locked;

/* ---------- بيانات تجريبية ---------- */
const demoExtras = s => { const time = modeOf(s) === 'time', first = s.services[0].id; s.services.push(...(EXTRAS[s.type] || []).slice(0, 3).map(([n, d, p]) => ({ id: uid(), name: LANGS.ar.dict[n] || n, dur: time ? d : 0, price: p, addonOf: first, ...(time ? {} : { qty: 1 }) }))); };
async function makeShop(o) {
  const id = uid(), mode = TYPES[o.type || 'barber'].mode || 'time';
  return {
    id, type: o.type || 'barber', pay: { instapay: '', wallet: '' }, country: o.country || DEFAULT_COUNTRY, name: o.name, gov: o.gov, city: o.city, address: o.address || '', phone: o.phone || '',
    open: o.open || '10:00', close: o.close || '00:00', step: TYPES[o.type || 'barber'].step || 15, offDays: o.offDays || [], demo: !!o.demo,
    pin: await hashPin(o.pin, id),
    services: (o.services || TYPES[o.type || 'barber'].services.map(([n, d, p]) => [t(n), d, p]))
      .map(([name, b, c]) => mode === 'time' ? { id: uid(), name, dur: b, price: c } : { id: uid(), name, price: b, qty: c, dur: 0 }), // daily/seats: [الاسم, السعر, العدد]
    trips: [], loyalty: 0,
    barbers: (o.barbers || TYPES[o.type || 'barber'].team.map(n => t(n))).map(name => ({ id: uid(), name, commission: TYPES[o.type || 'barber'].resource ? 0 : 40, active: true }))
  };
}
async function seed() {
  db = { v: 1, shops: [], bookings: [], moves: [], sales: [], products: [], reviews: [], closes: {}, mine: [], favs: [] };
  const ar = k => LANGS.ar.dict[k];
  const demo = [
    ['صالون الأسطى', 'القاهرة', 'مدينة نصر', 1], ['باربر لاونج', 'الجيزة', 'المهندسين', 1.5],
    ['صالون البحر', 'الإسكندرية', 'سموحة', 1.1], ['قصّة وذوق', 'الدقهلية', 'المنصورة', .8],
    ['صالون الواحة', 'مطروح', 'مرسى مطروح', .9], ['ملوك المقص', 'أسيوط', 'أسيوط', .7]
  ];
  for (const [name, gov, city, k] of demo) {
    const s = await makeShop({ name, gov, city, pin: '1234', demo: true, address: ar('Demo address') });
    s.services.forEach(x => x.name = ar(x.name) || x.name);
    s.barbers.forEach(x => x.name = ar(x.name) || x.name);
    s.services.forEach(x => x.price = Math.round(x.price * k / 5) * 5);
    demoExtras(s); db.shops.push(s);
    db.products.push({ id: uid(), shopId: s.id, name: 'واكس شعر', price: 120, cost: 70, qty: 12 },
      { id: uid(), shopId: s.id, name: 'زيت دقن', price: 150, cost: 90, qty: 6 });
    db.reviews.push({ id: uid(), shopId: s.id, name: 'تقييم تجريبي', stars: k >= 1 ? 5 : 4, text: 'مثال لشكل التقييم', date: now().date });
  }
  save();
}
async function load() {
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!validDb(db)) await seed();
  upgrade(db);
  await seedTypes();
}
/* بيانات النسخ القديمة */
const upgrade = d => d.shops.forEach(s => { s.country ||= DEFAULT_COUNTRY; s.type ||= 'barber'; s.pay ||= { instapay: '', wallet: '' }; s.trips ||= []; s.loyalty ||= 0; });
/* مكان تجريبي لكل نشاط في القاهرة (بيتضاف مرة واحدة) */
async function seedTypes() {
  if (db.typed === Object.keys(TYPES).length) return demoTrips();
  const ar = k => LANGS.ar.dict[k] || k, areas = ['مدينة نصر', 'مصر الجديدة', 'المعادي', 'التجمع الخامس', 'شبرا', 'الزمالك'];
  let i = 0;
  for (const type of liveTypes().filter(k => !db.shops.some(s => s.type === k))) {
    const s = await makeShop({ type, name: ar(TYPES[type].label), gov: 'القاهرة', city: areas[i++ % areas.length], pin: '1234', demo: true, address: ar('Demo address') });
    s.services.forEach(x => x.name = ar(x.name));
    s.barbers.forEach(x => x.name = ar(x.name));
    demoExtras(s); db.shops.push(s);
  }
  db.typed = Object.keys(TYPES).length; demoTrips(); save();
}
/* مواعيد رحلات تجريبية قدام دايماً */
function demoTrips() {
  let added = false;
  db.shops.filter(s => s.demo && modeOf(s) === 'seats' && !s.trips.some(x => x.date > now(s).date)).forEach(s => {
    for (let d = 2; d <= 14; d += 4) mainServices(s).forEach(x => s.trips.push({ id: uid(), serviceId: x.id, date: addDays(now(s).date, d), time: '09:00', seats: x.qty, price: x.price }));
    added = true;
  });
  if (added) save();
}
function validDb(d) {
  return !!d && d.v === 1 && ['shops', 'bookings', 'moves', 'sales', 'products', 'reviews', 'mine', 'favs'].every(k => Array.isArray(d[k])) && typeof d.closes === 'object';
}
