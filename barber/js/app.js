/* واجهة العميل + أدوات مشتركة */
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => `${Math.round(n * 100) / 100} ${COUNTRY.currency}`;
const digits = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const normPhone = s => digits(s).replace(/[\s()-]/g, '').replace(/^(\+|00)?20(?=1)/, '0');
const time12 = m => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`; };
const dayName = d => new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const STATUS = { booked: 'محجوز', arrived: 'وصل', done: 'خلص', cancelled: 'ملغي', noshow: 'مجاش' };
const tag = s => `<span class="tag ${s}">${STATUS[s]}</span>`;
const shopById = id => db.shops.find(s => s.id === id);
const opt = (v, label, sel) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(label)}</option>`;
const options = (list, sel, all) => (all ? opt('', all, sel) : '') + list.map(x => opt(x, x, sel)).join('');

function toast(msg) {
  const t = $('#toast'), m = $('#modal');
  (m.open ? m : document.body).appendChild(t);
  t.textContent = msg; t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2800);
}
function modal(html) { const m = $('#modal'); m.innerHTML = html + '<button class="btn line sm" data-act="close-modal">إغلاق</button>'; m.showModal(); }
const closeModal = () => { const m = $('#modal'); document.body.appendChild($('#toast')); if (m.open) m.close(); };

/* كل زر data-act وكل فورم data-form */
const ACT = {}, FORM = {};
let view = { q: '', gov: '', city: '', sort: 'rating' }, wiz = null;

const rating = id => { const r = db.reviews.filter(x => x.shopId === id); return r.length ? { avg: sum(r, x => x.stars) / r.length, n: r.length } : { avg: 0, n: 0 }; };
const minPrice = s => s.services.length ? Math.min(...s.services.map(x => x.price)) : 0;
const stars = r => r.n ? `★ ${r.avg.toFixed(1)} <span class="mut">(${r.n})</span>` : '<span class="mut">جديد</span>';

function shopCards() {
  const q = view.q.trim();
  const list = db.shops.filter(s => (!view.gov || s.gov === view.gov) && (!view.city || s.city === view.city) && (!q || (s.name + ' ' + s.city + ' ' + s.address).includes(q)));
  const fav = s => db.favs.includes(s.id) ? 1 : 0;
  list.sort((a, b) => fav(b) - fav(a) || (view.sort === 'price' ? minPrice(a) - minPrice(b) : rating(b.id).avg - rating(a.id).avg));
  if (!list.length) return '<div class="card">مفيش محلات هنا لسه. <a href="#/owner">سجّل أول محل في منطقتك</a>.</div>';
  return `<div class="grid">${list.map(s => `<article class="card">
    <div class="row between"><h3>${esc(s.name)}</h3><button class="btn line sm" data-act="fav" data-id="${esc(s.id)}" aria-label="مفضلة">${fav(s) ? '♥' : '♡'}</button></div>
    <div>${stars(rating(s.id))} ${s.demo ? '<span class="tag">تجريبي</span>' : ''}</div>
    <div class="mut">📍 ${esc(s.city)}، ${esc(s.gov)}</div>
    <div class="mut">تبدأ من ${money(minPrice(s))}</div>
    <a class="btn acc" href="#/shop/${esc(s.id)}">احجز</a></article>`).join('')}</div>`;
}
function home() {
  return `<section class="hero"><h1>احجز حلاقك ومتستناش دورك</h1>
  <p>من غير تسجيل ولا باسورد. اختار المحل والخدمة والميعاد وخلاص.</p>
  <div class="filters">
   <input type="search" data-on="q" placeholder="اسم المحل أو المنطقة" value="${esc(view.q)}" aria-label="بحث">
   <select data-on="gov" aria-label="المحافظة">${options(Object.keys(GOVS), view.gov, 'كل المحافظات')}</select>
   <select data-on="city" aria-label="المدينة">${options(GOVS[view.gov] || [], view.city, 'كل المدن')}</select>
   <select data-on="sort" aria-label="الترتيب">${opt('rating', 'الأعلى تقييماً', view.sort)}${opt('price', 'الأرخص', view.sort)}</select>
  </div></section><div id="results">${shopCards()}</div>`;
}
ACT.fav = el => {
  const id = el.dataset.id;
  db.favs = db.favs.includes(id) ? db.favs.filter(x => x !== id) : [...db.favs, id];
  save(); render();
};

/* ---------- صفحة المحل والحجز ---------- */
function wizTotals(shop) {
  const sv = shop.services.filter(s => wiz.services.includes(s.id));
  return { sv, dur: sum(sv, s => s.dur), total: sum(sv, s => s.price) };
}
function shopPage(id) {
  const s = shopById(id);
  if (!s) return '<div class="card">المحل مش موجود. <a href="#/">رجوع</a></div>';
  if (!wiz || wiz.shopId !== id) wiz = { shopId: id, services: [], barberId: '', date: '', start: null };
  const reviews = db.reviews.filter(r => r.shopId === id).slice(-6).reverse();
  const days = Array.from({ length: 14 }, (_, i) => addDays(bizToday(s), i));
  if (!wiz.date) wiz.date = days.find(d => !s.offDays.includes(weekday(d))) || days[0];
  const t = wizTotals(s);
  const free = t.dur ? slots(s, wiz.barberId, wiz.date, t.dur, wiz.moveId) : [];
  if (!free.some(x => x.start === wiz.start)) wiz.start = null;
  const last = db.bookings.find(b => db.mine.includes(b.id));
  return `<div class="card"><h1>${esc(s.name)}</h1>
   <div>${stars(rating(id))} · 📍 ${esc(s.city)}، ${esc(s.gov)}${s.address ? ' · ' + esc(s.address) : ''}</div>
   <div class="mut">من ${time12(toMin(s.open))} لـ ${time12(toMin(s.close))}</div>
   <div class="row"><a class="btn line sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([s.name, s.address, s.city, s.gov, COUNTRY.name].join(' '))}">الخريطة</a>
   ${s.phone ? `<a class="btn line sm" href="tel:${esc(s.phone)}">اتصال</a><a class="btn line sm" target="_blank" rel="noopener" href="https://wa.me/${COUNTRY.dial}${esc(s.phone.replace(/^0/, ''))}">واتساب</a>` : ''}
   <button class="btn line sm" data-act="share" data-id="${esc(id)}">مشاركة</button></div></div>
  ${wiz.moveId ? '<div class="card">بتغيّر ميعاد حجزك: اختار اليوم والوقت الجديد ودوس تأكيد.</div>' : ''}
  <div class="card"><h2>١. الخدمات</h2>${s.services.map(x => `<label class="check"><span><input type="checkbox" data-on="svc" value="${esc(x.id)}" ${wiz.services.includes(x.id) ? 'checked' : ''} ${wiz.moveId ? 'disabled' : ''}>${esc(x.name)} <span class="mut">${x.dur} دقيقة</span></span><b>${money(x.price)}</b></label>`).join('')}</div>
  <div class="card"><h2>٢. الحلاق</h2><select data-on="barber" aria-label="الحلاق">${opt('', 'أي حلاق فاضي', wiz.barberId)}${s.barbers.filter(b => b.active).map(b => opt(b.id, b.name, wiz.barberId)).join('')}</select></div>
  <div class="card"><h2>٣. الميعاد</h2><div class="days">${days.map(d => `<button data-act="day" data-d="${d}" class="${d === wiz.date ? 'on' : ''}" ${s.offDays.includes(weekday(d)) ? 'disabled' : ''}>${dayName(d)}</button>`).join('')}</div>
   ${!t.dur ? '<p class="mut">اختار خدمة الأول.</p>' : !free.length ? '<p class="mut">مفيش مواعيد فاضية في اليوم ده، جرّب يوم تاني.</p>' :
    `<div class="slots">${free.map(x => `<button data-act="slot" data-t="${x.start}" class="${x.start === wiz.start ? 'on' : ''}">${time12(x.start)}${x.start >= 1440 ? ' 🌙' : ''}</button>`).join('')}</div>`}</div>
  <div class="card"><h2>٤. التأكيد</h2><p><b>${t.sv.length} خدمة · ${t.dur} دقيقة · ${money(t.total)}</b> <span class="mut">الدفع في المحل</span></p>
   <form data-form="book"><label>اسمك<input name="name" required maxlength="40" value="${esc(last?.name)}" autocomplete="name"></label>
   <label>رقم الموبايل<input name="phone" required inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" value="${esc(last?.phone)}" autocomplete="tel"></label>
   <button class="btn acc" ${wiz.start === null ? 'disabled' : ''}>تأكيد الحجز</button></form></div>
  ${reviews.length ? `<div class="card"><h2>التقييمات</h2>${reviews.map(r => `<p><b>${esc(r.name)}</b> ${'★'.repeat(r.stars)}<br>${esc(r.text)}</p>`).join('')}</div>` : ''}`;
}
ACT.day = el => { wiz.date = el.dataset.d; wiz.start = null; render(true); };
ACT.slot = el => { wiz.start = +el.dataset.t; render(true); };
ACT.share = async el => {
  const url = location.href.split('#')[0] + '#/shop/' + el.dataset.id;
  try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); toast('اللينك اتنسخ'); } } catch (e) { /* المستخدم لغى المشاركة */ }
};
FORM.book = f => {
  const s = shopById(wiz.shopId), t = wizTotals(s);
  const name = f.name.value.trim(), phone = normPhone(f.phone.value);
  if (!name) return toast('اكتب اسمك');
  if (!COUNTRY.phone.test(phone)) return toast('رقم الموبايل مش صحيح');
  if (!t.dur || wiz.start === null) return toast('اختار الخدمة والميعاد');
  const slot = slots(s, wiz.barberId, wiz.date, t.dur, wiz.moveId).find(x => x.start === wiz.start);
  if (!slot) { render(true); return toast('الميعاد اتحجز حالاً، اختار غيره'); }
  const today = now().date;
  if (!wiz.moveId && db.bookings.filter(b => b.shopId === s.id && b.phone === phone && b.status === 'booked' && b.date >= today).length >= 3)
    return toast('عندك 3 حجوزات مفتوحة بالرقم ده');
  let b = db.bookings.find(x => x.id === wiz.moveId);
  if (b) Object.assign(b, { date: wiz.date, start: wiz.start, barberId: slot.barberId, name, phone });
  else {
    b = { id: uid(), code: uid().slice(-5).toUpperCase(), shopId: s.id, barberId: slot.barberId, date: wiz.date, start: wiz.start, dur: t.dur, services: t.sv.map(x => ({ ...x })), total: t.total, name, phone, status: 'booked', source: 'online' };
    db.bookings.push(b); db.mine.unshift(b.id);
  }
  save(); wiz = null; location.hash = '#/ok/' + b.id;
};

const barberName = (s, id) => s.barbers.find(b => b.id === id)?.name || '';
function confirmation(id) {
  const b = db.bookings.find(x => x.id === id), s = b && shopById(b.shopId);
  if (!s) return '<div class="card">الحجز مش موجود.</div>';
  return `<div class="card"><h1>تم الحجز ✓</h1><div class="code">${esc(b.code)}</div>
   <p>${esc(s.name)} مع ${esc(barberName(s, b.barberId))}<br>${dayName(b.date)} · ${time12(b.start)}${b.start >= 1440 ? ' (بعد نص الليل)' : ''}<br>${b.services.map(x => esc(x.name)).join(' + ')} · ${money(b.total)}</p>
   <div class="row"><button class="btn" data-act="ics" data-id="${esc(b.id)}">ضيفه للتقويم</button><a class="btn line" href="#/my">حجوزاتي</a></div></div>`;
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
ACT.ics = el => {
  const b = db.bookings.find(x => x.id === el.dataset.id), s = shopById(b.shopId);
  const stamp = m => addDays(b.date, Math.floor(m / 1440)).replace(/-/g, '') + 'T' + hhmm(m).replace(':', '') + '00';
  const t = x => String(x).replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, ' ');
  download('miaadak.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//miaadak//AR', 'BEGIN:VEVENT', `UID:${b.id}@miaadak`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=${COUNTRY.tz}:${stamp(b.start)}`, `DTEND;TZID=${COUNTRY.tz}:${stamp(b.start + b.dur)}`,
    `SUMMARY:${t('حلاقة في ' + s.name)}`, `LOCATION:${t(s.city + ' ' + s.address)}`, 'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
};
function myBookings() {
  const list = db.mine.map(id => db.bookings.find(b => b.id === id)).filter(Boolean);
  if (!list.length) return '<div class="card">لسه معندكش حجوزات. <a href="#/">دوّر على محل</a></div>';
  return '<h1>حجوزاتي</h1>' + list.map(b => {
    const s = shopById(b.shopId);
    return `<div class="card"><div class="row between"><h3>${esc(s.name)}</h3>${tag(b.status)}</div>
     <p>${dayName(b.date)} · ${time12(b.start)} · ${b.services.map(x => esc(x.name)).join(' + ')} · ${money(b.total)} · كود ${esc(b.code)}</p><div class="row">
     ${b.status === 'booked' ? `<button class="btn sm" data-act="move" data-id="${esc(b.id)}">غيّر الميعاد</button><button class="btn bad sm" data-act="cancel" data-id="${esc(b.id)}">إلغاء</button>` : ''}
     ${b.status === 'done' && !db.reviews.some(r => r.bookingId === b.id) ? `<button class="btn acc sm" data-act="review" data-id="${esc(b.id)}">قيّم</button>` : ''}
     <button class="btn line sm" data-act="again" data-id="${esc(b.id)}">احجز تاني</button></div></div>`;
  }).join('');
}
function rebook(b, move) {
  const s = shopById(b.shopId);
  wiz = { shopId: b.shopId, services: b.services.map(x => x.id).filter(id => move || s.services.some(v => v.id === id)), barberId: b.barberId, date: '', start: null, moveId: move ? b.id : null };
  location.hash = '#/shop/' + b.shopId;
}
ACT.move = el => rebook(db.bookings.find(b => b.id === el.dataset.id), true);
ACT.again = el => rebook(db.bookings.find(b => b.id === el.dataset.id), false);
ACT.cancel = el => {
  if (!confirm('تلغي الحجز؟')) return;
  db.bookings.find(b => b.id === el.dataset.id).status = 'cancelled'; save(); render();
};
ACT.review = el => modal(`<h3>قيّم زيارتك</h3><form data-form="review" data-id="${esc(el.dataset.id)}"><label>التقييم<select name="stars">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select></label><label>رأيك<textarea name="text" maxlength="200"></textarea></label><button class="btn acc">إرسال</button></form>`);
FORM.review = f => {
  const b = db.bookings.find(x => x.id === f.dataset.id);
  if (!b || b.status !== 'done' || db.reviews.some(r => r.bookingId === b.id)) return;
  db.reviews.push({ id: uid(), bookingId: b.id, shopId: b.shopId, name: b.name, stars: +f.stars.value, text: f.elements.text.value.trim(), date: now().date });
  save(); closeModal(); render(); toast('شكراً على رأيك');
};
ACT['close-modal'] = closeModal;

/* ---------- التنقل والأحداث ---------- */
function render(keepScroll) {
  const [, page, arg] = location.hash.split('/');
  const y = scrollY, app = $('#app'), days = $('.days', app)?.scrollLeft;
  app.innerHTML = page === 'shop' ? shopPage(arg) : page === 'ok' ? confirmation(arg) : page === 'my' ? myBookings() : page === 'owner' ? ownerPage(arg) : home();
  if (keepScroll) { scrollTo(0, y); if ($('.days', app)) $('.days', app).scrollLeft = days || 0; }
}
async function start() {
  await load();
  addEventListener('hashchange', () => { closeModal(); render(); scrollTo(0, 0); });
  addEventListener('storage', e => { if (e.key === KEY) load().then(() => render(true)); });
  document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el) ACT[el.dataset.act]?.(el); });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); FORM[f.dataset.form]?.(f); } });
  const changed = e => {
    const k = e.target.dataset.on; if (!k) return;
    const v = e.target.value;
    if (k === 'q') { view.q = v; $('#results').innerHTML = shopCards(); return; }
    if (e.type !== 'change') return;
    if (k === 'svc') { wiz.services = e.target.checked ? [...wiz.services, v] : wiz.services.filter(x => x !== v); render(true); }
    else if (k === 'barber') { wiz.barberId = v; render(true); }
    else if (k === 'gov') { view.gov = v; view.city = ''; render(true); }
    else if (k === 'city' || k === 'sort') { view[k] = v; render(true); }
    else if (k === 'regGov') $('[name=city]', e.target.form).innerHTML = options(GOVS[v] || []);
    else if (k !== 'restore') ownerChange(k, v);
  };
  document.addEventListener('input', changed);
  document.addEventListener('change', changed);
  render();
}
