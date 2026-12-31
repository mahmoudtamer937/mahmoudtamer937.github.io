/* واجهة العميل + أدوات مشتركة */
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const locale = () => LANGS[lang].locale;
const money = (n, shop) => new Intl.NumberFormat(locale(), { style: 'currency', currency: countryOf(shop).currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);
const digits = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
/* يحول الرقم الدولي للشكل المحلي للدولة */
function normPhone(s, country) {
  const c = countryOf({ country });
  return digits(s).replace(/[\s()-]/g, '').replace(new RegExp(`^(\\+|00)${c.dial}`), c.trunk).replace(new RegExp(`^${c.dial}(?=1)`), c.trunk);
}
const waLink = (shop, phone) => `https://wa.me/${countryOf(shop).dial}${esc(phone.slice(countryOf(shop).trunk.length))}`;
const shopLink = id => location.href.split(/[?#]/)[0] + (/[?&](cloud=1|demo)/.exec(location.search) ? location.search : '') + '#/shop/' + id;
const time12 = m => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${t(h < 12 ? 'AM' : 'PM')}`; };
const dateFmt = (d, o) => new Intl.DateTimeFormat(locale(), { ...o, timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const dayName = d => dateFmt(d, { weekday: 'long', day: 'numeric', month: 'short' });
/* بيانات المحلات التجريبية بس هي اللي بتترجم. اللي صاحب المحل بيكتبه بيظهر زي ما هو */
const dn = (shop, text) => {
  if (!shop?.demo) return text;
  const key = Object.keys(LANGS.ar.dict).find(k => LANGS.ar.dict[k] === text);
  return key ? t(key) : text;
};
const STATUS = { booked: 'Booked', arrived: 'Arrived', done: 'Done', cancelled: 'Cancelled', noshow: 'No-show' };
const tag = s => `<span class="tag ${s}">${t(STATUS[s])}</span>`;
const shopById = id => db.shops.find(s => s.id === id);
const opt = (v, label, sel) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(label)}</option>`;
const options = (list, sel, all) => (all ? opt('', all, sel) : '') + list.map(x => opt(x, place(x), sel)).join('');
const serviceNames = (shop, b) => b.services.map(x => esc(dn(shop, x.name))).join(' + ') + (b.days ? ` · ${t('{n} days', { n: b.days })}` : '') + (b.seats ? ` · ${t('{n} seats', { n: b.seats })}` : '');
const whenText = b => `${dayName(b.date)} · ${time12(b.start)}`;
const reminderText = (s, b) => t('Hi {name}, a reminder of your booking on {day} at {time} at {shop}', { name: b.name, day: dayName(b.date), time: time12(b.start), shop: dn(s, s.name) });

function toast(msg) {
  const el = $('#toast'), m = $('#modal');
  (m.open ? m : document.body).appendChild(el);
  el.textContent = msg; el.classList.add('on');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2800);
}
function modal(html) { const m = $('#modal'); m.innerHTML = html + `<div class="mfoot"><button class="btn line sm" data-act="close-modal">${t('Close')}</button><img src="brand/logo.svg" alt="Bookvo"></div>`; m.showModal(); }
const closeModal = () => { const m = $('#modal'); document.body.appendChild($('#toast')); if (m.open) m.close(); };

/* كل زر data-act وكل فورم data-form */
const ACT = {}, FORM = {};
let view = { pos: null, map: false, q: '', type: '', country: '', gov: '', city: '', sort: 'rating' }, wiz = null;

const rating = id => { const r = db.reviews.filter(x => x.shopId === id); return r.length ? { avg: sum(r, x => x.stars) / r.length, n: r.length } : { avg: 0, n: 0 }; };
/* ترتيب "الأعلى تقييماً": متوسط موزون، عشان تقييم واحد 5 نجوم مايسبقش مكان عليه تقييمات كتير */
const score = id => { const r = rating(id); return (r.avg * r.n + 3.5 * 3) / (r.n + 3); };
const byRating = (a, b) => score(b.id) - score(a.id) || rating(b.id).n - rating(a.id).n;
/* صفحات بتضيفها ملفات تانية (السياسات، الإدارة) */
const ROUTES = {};
const demoName = s => esc(dn(s, s.name));
/* الإضافة خدمة مربوطة بخدمة أساسية، وبتظهر لما العميل يختارها */
const isAddon = (s, x) => !!x.addonOf && s.services.some(v => v.id === x.addonOf && !v.addonOf);
const mainServices = s => s.services.filter(x => !isAddon(s, x));
const addonsOf = (s, x) => s.services.filter(v => v.addonOf === x.id && isAddon(s, v));
const minPrice = s => s.services.length ? Math.min(...mainServices(s).map(x => x.price)) : 0;
let group = 'all';
/* ترتيب الأقسام في عرض "الكل": مكان واحد من كل قسم */
const FEATURED = ['health', 'travel', 'food', 'fun', 'cars', 'home', 'beauty', 'events', 'services'];
const countryArt = () => COUNTRIES[view.country || DEFAULT_COUNTRY]?.art;
const stars = r => r.n ? `★ ${r.avg.toFixed(1)} <span class="mut">(${r.n})</span>` : `<span class="mut">${t('New')}</span>`;
const where = s => `${icon('pin')} ${esc(place(s.city))} · ${esc(place(s.gov))}`;
const color = group => `style="--c:${GROUP_COLORS[group]}"`;
const viewRegions = () => countryOf({ country: view.country }).regions;

function shownShops() {
  const q = view.q.trim().toLowerCase();
  const text = s => [t(typeOf(s).label), ...s.services.map(x => dn(s, x.name)), s.name, dn(s, s.name), s.city, place(s.city), s.gov, place(s.gov), s.address].join(' ').toLowerCase();
  // من غير اختيار نشاط أو بحث بنعرض القسم المفتوح بس
  const list = db.shops.filter(s => typeOf(s).live && s.approved !== false && (view.type || q || group === 'all' || typeOf(s).group === group) && (!view.type || s.type === view.type) && (!view.country || s.country === view.country) && (!view.gov || s.gov === view.gov) && (!view.city || s.city === view.city) && (!q || text(s).includes(q)));
  return list;
}
function shopCards() {
  const list = shownShops();
  const fav = s => db.favs.includes(s.id) ? 1 : 0, pinned = view.q.trim() ? () => 0 : fav; // في البحث: التقييم بس
  const far = x => posOf(x) ? kmBetween(view.pos, posOf(x)) : 1e9;
  list.sort((a, b) => view.sort === 'near' && view.pos ? far(a) - far(b) : pinned(b) - pinned(a) || (view.sort === 'price' ? minPrice(a) - minPrice(b) : byRating(a, b)));
  if (group === 'all' && !view.type && !view.q.trim() && view.sort !== 'near' && list.length > 12) {
    const first = FEATURED.map(g => list.find(s => typeOf(s).group === g)).filter(Boolean);
    list.splice(0, list.length, ...list.filter(s => db.favs.includes(s.id)), ...first.filter(s => !db.favs.includes(s.id)).sort(view.sort === 'price' ? (a, b) => minPrice(a) - minPrice(b) : byRating));
  }
  if (!list.length) return `<div class="card">${t('No shops here yet.')} <a href="#/owner">${t('Register the first shop in your area')}</a></div>`;
  return `<div class="grid">${list.map(shopCard).join('')}</div>`;
}
const shopCard = s => `<article class="card" ${color(typeOf(s).group)}>
    <div class="cover">${window.offerOf && offerOf(s) ? `<span class="off">${t('{n}% off', { n: offerOf(s).percent })}</span>` : ''}${coverArt(s.type)}${icon3d(s.type)}${s.demo ? `<span class="tag">${t('Demo')}</span>` : ''}<button data-act="fav" data-id="${esc(s.id)}" aria-pressed="${db.favs.includes(s.id)}" aria-label="${t('Favourite')}">${icon('heart')}</button></div>
    <div class="card-body"><h3>${esc(dn(s, s.name))}</h3>
    <div class="stars">${stars(rating(s.id))}</div>
    <div class="mut">${t(typeOf(s).label)}</div>
    <div class="mut meta">${where(s)}${distanceText(s)}</div>
    <div class="price">${minPrice(s) ? t('From {price}', { price: money(minPrice(s), s) }) : t('Free booking')}</div>
    <a class="btn acc" href="#/shop/${esc(s.id)}">${t('Book')}</a></div></article>`;
function home() {
  const countries = Object.keys(COUNTRIES), types = liveTypes();
  return `${upcomingBanner()}<section class="hero"><h1>${t('Your spot, saved.')}</h1>
  <div class="filters">
   <input type="search" data-on="q" placeholder="${t('Where shall we save your spot?')}" value="${esc(view.q)}" aria-label="${t('Search')}">
   <select data-on="gov" aria-label="${t('Region')}">${options(Object.keys(viewRegions()), view.gov, t('All regions'))}</select>
   <select data-on="city" aria-label="${t('City')}">${options(viewRegions()[view.gov] || [], view.city, t('All cities'))}</select>
   <select data-on="sort" aria-label="${t('Sort')}">${opt('rating', t('Top rated'), view.sort)}${opt('price', t('Cheapest'), view.sort)}</select>
  </div></section>
  <div class="row finder"><button class="btn line" data-act="near" aria-pressed="${view.sort === 'near'}">${icon('nav')} ${t('Nearest to me')}</button><button class="btn line" data-act="map" aria-pressed="${view.map}">${icon('map')} ${t(view.map ? 'Hide map' : 'Show on map')}</button></div>
  ${view.map ? '<div id="map"></div>' : ''}
  <ol class="steps"><li>${icon3d('tap')}${t('Pick a service')}</li><li>${icon3d('clock')}${t('Pick your time')}</li><li>${icon3d('bell')}${t('We remind you')}</li></ol>
  ${catsNav()}
  <div id="results">${shopCards()}</div>`;
}
ACT.fav = el => {
  const id = el.dataset.id;
  db.favs = db.favs.includes(id) ? db.favs.filter(x => x !== id) : [...db.favs, id];
  save(); render();
};

ACT.group = el => { group = el.dataset.id; view.type = ''; render(true); };
ACT.cat = el => {
  view.type = view.type === el.dataset.id ? '' : el.dataset.id; render(true);
  if (view.type) $('#results').scrollIntoView({ behavior: 'smooth' });
};

/* ---------- صفحة المحل والحجز ---------- */
const shopHead = s => `<div class="card shop-head" ${color(typeOf(s).group)}><h1>${esc(dn(s, s.name))}</h1>
   <div>${stars(rating(s.id))} · ${where(s)}${s.address ? ' · ' + esc(dn(s, s.address)) : ''}</div>
   <div class="row"><a class="btn line sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery(s))}">${t('Map')}</a>
   ${s.phone ? `<a class="btn line sm" href="tel:${esc(s.phone)}">${t('Call')}</a><a class="btn line sm" target="_blank" rel="noopener" href="${waLink(s, s.phone)}">${t('WhatsApp')}</a>` : ''}
   <button class="btn line sm" data-act="share" data-id="${esc(s.id)}">${t('Share')}</button>
   <button class="btn line sm heart" data-act="fav" data-id="${esc(s.id)}" aria-pressed="${db.favs.includes(s.id)}">${icon('heart')} ${t('Favourite')}</button></div></div>`;
const bindInput = (label, name, on, value, extra) => `<label>${t(label)}<input name="${name}" data-on="${on}" value="${esc(value)}" ${extra || ''}></label>`;
/* حجز بالأيام أو بالمقاعد */
/* إضافات الإيجار والرحلات: سعرها لكل يوم أو لكل فرد */
const pickedAddons = (s, main) => addonsOf(s, main).filter(x => wiz.services.includes(x.id));
const addonSum = (s, main) => sum(pickedAddons(s, main), x => x.price);
const addonRows = (s, main, unit) => { const list = addonsOf(s, main); return !list.length ? '' : `<div class="addons"><p class="mut">${t('Add to it?')}</p>${list.map(x => `<label class="check"><span><input type="checkbox" data-on="svc" value="${esc(x.id)}" ${wiz.services.includes(x.id) ? 'checked' : ''}>${esc(dn(s, x.name))} <span class="mut">${unit}</span></span><b>${money(x.price, s)}</b></label>`).join('')}</div>`; };
function otherPage(s) {
  if (!wiz || wiz.shopId !== s.id) wiz = { shopId: s.id, date: '', days: 1, pick: '', services: [], seats: 1, name: null, phone: null };
  const last = db.bookings.find(b => db.mine.includes(b.id)), today = now(s).date;
  wiz.date ||= addDays(today, 1);
  let choose, total = 0, ok = false;
  if (modeOf(s) === 'daily') {
    const list = mainServices(s).map(x => ({ x, free: unitsFree(s, x, wiz.date, wiz.days) }));
    const chosen = list.find(o => o.x.id === wiz.pick && o.free > 0);
    if (chosen) { total = (chosen.x.price + addonSum(s, chosen.x)) * wiz.days; ok = true; }
    choose = `<div class="filters">${bindInput('Start date', 'date', 'wdate', wiz.date, `type="date" min="${today}" max="${addDays(today, 365)}"`)}
      <label>${t('Number of days or nights')}<select data-on="wdays">${Array.from({ length: 30 }, (_, i) => opt(String(i + 1), String(i + 1), String(wiz.days))).join('')}</select></label></div>
      ${list.map(o => `<label class="check"><span><input type="radio" name="pick" data-on="wpick" value="${esc(o.x.id)}" ${o === chosen ? 'checked' : ''} ${o.free > 0 ? '' : 'disabled'}>${esc(dn(s, o.x.name))} <span class="mut">${o.free > 0 ? t('Available: {n}', { n: o.free }) : t('Fully booked')}</span></span><b>${money(o.x.price, s)} / ${t('day')}</b></label>${o === chosen ? addonRows(s, o.x, t('per day')) : ''}`).join('')}`;
  } else {
    const list = s.trips.filter(x => x.date > today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(x => ({ x, left: seatsLeft(s, x), sv: s.services.find(v => v.id === x.serviceId) })).filter(o => o.sv);
    const chosen = list.find(o => o.x.id === wiz.pick && o.left >= wiz.seats);
    if (chosen) { total = (chosen.x.price + addonSum(s, chosen.sv)) * wiz.seats; ok = true; }
    choose = `<label>${t('Number of seats')}<select data-on="wseats">${Array.from({ length: 10 }, (_, i) => opt(String(i + 1), String(i + 1), String(wiz.seats))).join('')}</select></label>
      ${list.map(o => `<label class="check"><span><input type="radio" name="pick" data-on="wpick" value="${esc(o.x.id)}" ${o === chosen ? 'checked' : ''} ${o.left >= wiz.seats ? '' : 'disabled'}>${esc(dn(s, o.sv.name))}<br><span class="mut">${dayName(o.x.date)} · ${time12(toMin(o.x.time))} · ${t('Seats left: {n}', { n: o.left })}</span></span><b>${money(o.x.price, s)}</b></label>${o === chosen ? addonRows(s, o.sv, t('per person')) : ''}`).join('') || `<p class="mut">${t('No upcoming dates yet.')}</p>`}`;
  }
  return `${shopHead(s)}<div class="card">${choose}</div>
   <div class="card"><h2>${t('Total: {total}', { total: money(total, s) })}</h2><form data-form="other">
   ${window.familyRow ? familyRow() : ''}${bindInput('Your name', 'name', 'wname', wiz.name ?? last?.name, 'required maxlength="40" autocomplete="name"')}
   ${bindInput(typeOf(s).note || 'Notes (optional)', 'note', 'wnote', wiz.note, 'maxlength="200"')}
   ${bindInput('Mobile number', 'phone', 'wphone', wiz.phone ?? last?.phone, 'required inputmode="tel" dir="ltr" autocomplete="tel"')}
   ${(wiz.total = total, couponField(s))}${payChoice(s, total)}<button class="btn acc" ${ok ? '' : 'disabled'}>${t('Confirm booking')}</button></form></div>`;
}
/* بيطبق الكود على الحجز وقت التأكيد (النسخة التجريبية) */
const demoOff = (s, total) => { const code = couponCode(wiz.coupon), c = code && (s.coupons || []).find(x => x.active && x.code === code && x.until >= now(s).date);
  return c ? { total: discounted(total, c.percent), coupon: code, couponPercent: c.percent } : { total }; };
FORM.other = f => {
  const s = shopById(wiz.shopId), mode = modeOf(s), today = now(s).date;
  const name = f.elements.name.value.trim(), phone = normPhone(f.elements.phone.value, s.country);
  if (!name) return toast(t('Enter your name'));
  if (!countryOf(s).phone.test(phone)) return toast(t('That mobile number is not valid'));
  if (db.bookings.filter(b => b.shopId === s.id && b.phone === phone && b.status === 'booked' && b.date >= today).length >= 3) return toast(t('You already have 3 open bookings with this number'));
  const b = { id: uid(), code: uid().slice(-5).toUpperCase(), shopId: s.id, barberId: '', name, phone, status: 'booked', source: 'online', note: (wiz.note || '').trim() };
  if (mode === 'daily') {
    const x = s.services.find(v => v.id === wiz.pick);
    if (!x || wiz.date < today || unitsFree(s, x, wiz.date, wiz.days) < 1) { render(true); return toast(t('No longer available, pick another')); }
    Object.assign(b, { date: wiz.date, start: toMin(s.open), days: wiz.days, dur: wiz.days * 1440, services: [x, ...pickedAddons(s, x)].map(v => ({ ...v })), total: (x.price + addonSum(s, x)) * wiz.days });
  } else {
    const trip = s.trips.find(v => v.id === wiz.pick), x = trip && s.services.find(v => v.id === trip.serviceId);
    if (!x || trip.date <= today || seatsLeft(s, trip) < wiz.seats) { render(true); return toast(t('No longer available, pick another')); }
    Object.assign(b, { date: trip.date, start: toMin(trip.time), dur: 60, tripId: trip.id, seats: wiz.seats, services: [x, ...pickedAddons(s, x)].map(v => ({ ...v })), total: (trip.price + addonSum(s, x)) * wiz.seats });
  }
  const way = f.elements.pay.value, ref = (wiz.ref || '').trim();
  if (needDeposit(s, b.total, phone, way)) return;
  if (way && !ref) return toast(t('Enter the transfer reference'));
  if (way && payWays(s).includes(way)) { b.deposit = depositDue(s, b.total, phone); b.prepay = { method: way, ref, amount: b.deposit || b.total }; }
  Object.assign(b, demoOff(s, b.total)); db.bookings.push(b); db.mine.unshift(b.id); save(); wiz = null; location.hash = '#/ok/' + b.id;
};
const TRANSFER = { instapay: 'InstaPay', wallet: 'Mobile wallet' };
const payWays = s => countryOf(s).methods.filter(m => TRANSFER[m] && s.pay?.[m]);
/* العربون: المكان ممكن يطلبه من الكل، واللي ماجاش مرتين بيتطلب منه دايماً.
   بيرجع 0 لو مش مطلوب، و -1 لو مطلوب والمكان مالوش طريقة تحويل. في النسخة الحقيقية القاعدة هي اللي بتتأكد (wiz.flagged) */
const flagged = phone => !!wiz?.flagged || (!!phone && db.bookings.filter(b => b.status === 'noshow' && b.phone === phone).length >= 2);
function depositDue(s, total, phone) {
  const f = flagged(phone);
  if (!payWays(s).length) return f ? -1 : 0;
  if (s.deposit > 0) return total > 0 ? Math.min(s.deposit, total) : s.deposit;
  return f ? Math.round(total * .25) : 0;
}
/* true لو الحجز مايكملش من غير عربون */
function needDeposit(s, total, phone, way) {
  const due = depositDue(s, total, phone);
  if (due < 0) { toast(t('This number missed appointments before. Please call the place to book.')); return true; }
  if (due && !way) { wiz.flagged ||= flagged(phone); render(true); toast(t('A deposit is needed to confirm this booking')); return true; }
  return false;
}
function payChoice(s, total) {
  const ways = payWays(s), due = Math.max(0, depositDue(s, total, normPhone(wiz.phone || '', s.country)));
  if (!ways.includes(wiz.pay)) wiz.pay = due ? ways[0] : '';
  const radio = (v, label) => `<label class="check"><span><input type="radio" name="pay" data-on="wpay" value="${v}" ${wiz.pay === v ? 'checked' : ''}>${label}</span></label>`;
  return `<p><b>${t(due ? 'Deposit to confirm your booking' : 'Payment')}</b></p>${due ? `<p>${t('Pay {amount} now, the rest at the place.', { amount: money(due, s) })}${wiz.flagged ? ' ' + t('This number missed appointments before.') : ''}</p>` : radio('', t('Pay at the shop'))}${ways.map(m => radio(m, t('Transfer now by {method}', { method: t(TRANSFER[m]) }))).join('')}
   ${wiz.pay ? `<div class="card"><p>${t('Send {amount} to:', { amount: money(due || total, s) })} <b dir="ltr">${esc(s.pay[wiz.pay])}</b></p><label>${t('Transfer reference or sender number')}<input name="ref" data-on="wref" maxlength="40" value="${esc(wiz.ref)}"></label><p class="mut">${t(due ? 'Your booking is confirmed once the place receives the deposit.' : 'The shop checks the transfer and confirms it when you arrive.')}</p></div>` : ''}`;
}
const svcRow = (s, x, note) => `<label class="check"><span><input type="checkbox" data-on="svc" value="${esc(x.id)}" ${wiz.services.includes(x.id) ? 'checked' : ''}>${esc(dn(s, x.name))} <span class="mut">${t('{n} min', { n: x.dur })}${note ? ' · ' + note : ''}</span></span><b>${money(x.price, s)}</b></label>`;
function wizTotals(shop) {
  wiz.services = wiz.services.filter(id => { const x = shop.services.find(v => v.id === id); return !x || !isAddon(shop, x) || wiz.services.includes(x.addonOf); });
  const sv = shop.services.filter(s => wiz.services.includes(s.id));
  return { sv, dur: sum(sv, s => s.dur), total: sum(sv, s => s.price) };
}
/* خدمة مش في قايمة المكان: العميل يكتبها، وصاحب المكان يسعّرها في الحساب */
const askedOf = note => (note || '').startsWith('➕ ') ? note.slice(2).split(' 📣')[0].split(' | ')[0].split('، ').filter(Boolean) : [];
/* بيضيف للملاحظة الخدمات المطلوبة، ومصدر العميل لو جه من لينك متعلّم */
const withAsked = note => {
  const from = sessionStorage.getItem('bookvo.from'), asked = wiz.custom?.length ? '➕ ' + wiz.custom.join('، ') + (note ? ' | ' + note : '') : note;
  return [(asked || '').slice(0, 185), from && '📣 ' + from].filter(Boolean).join(' ');
};
/* ملاحظة الحجز بعد التعديل: المطلوب القديم + الجديد، ومصدر العميل زي ما هو */
const movedNote = old => {
  const [body, from] = (old || '').split(' 📣 '), asked = [...askedOf(old), ...(wiz.custom || [])];
  const rest = (wiz.note || '').trim() || (body.startsWith('➕ ') ? body.split(' | ')[1] || '' : body.startsWith('📣') ? '' : body);
  const text = asked.length ? '➕ ' + asked.join('، ') + (rest ? ' | ' + rest : '') : rest;
  return [text.slice(0, 185), from && '📣 ' + from].filter(Boolean).join(' ');
};
/* الإجمالي بعد التعديل، ولو الحجز عليه خصم بيفضل */
const movedServices = (b, tot) => ({ services: tot.sv.map(x => ({ ...x })), dur: tot.dur, total: b.couponPercent ? Math.round(tot.total * (100 - b.couponPercent) / 100) : tot.total });
const customBox = tot => `<div class="custom">${(wiz.custom || []).map((x, i) => `<p class="row between"><span>➕ ${esc(x)}</span><button type="button" class="btn line sm" data-act="custom-del" data-i="${i}" aria-label="${t('Remove')}">✕</button></p>`).join('')}
  ${wiz.adding ? `<form data-form="custom" class="row"><input name="what" maxlength="30" required placeholder="${t('Write the service you need')}" aria-label="${t('Write the service you need')}"><button class="btn sm">${t('Add')}</button></form>` : (wiz.custom?.length || 0) < 3 ? `<button type="button" class="btn line" data-act="custom-open">${t('+ Add a service')}</button>` : ''}
  ${wiz.custom?.length ? `<p class="mut">${t('The place sets the price of the added service.')}${tot.dur ? '' : ' ' + t('Pick at least one service from the list too.')}</p>` : ''}</div>`;
ACT['custom-open'] = () => { wiz.adding = true; render(true); document.querySelector('[data-form=custom] input')?.focus(); };
ACT['custom-del'] = el => { wiz.custom.splice(+el.dataset.i, 1); render(true); };
FORM.custom = f => {
  const x = f.elements.what.value.replace(/[|،]/g, ' ').trim();
  if (!x) return;
  wiz.custom = [...(wiz.custom || []), x]; wiz.adding = false; render(true);
};
function shopPage(id) {
  const s = shopById(id);
  if (s && modeOf(s) !== 'time') return otherPage(s);
  if (!s) return `<div class="card">${t('Shop not found.')} <a href="#/">${t('Back')}</a></div>`;
  if (!wiz || wiz.shopId !== id) wiz = { shopId: id, services: [], barberId: '', date: '', start: null, name: null, phone: null };
  const reviews = db.reviews.filter(r => r.shopId === id).slice(-6).reverse();
  const days = Array.from({ length: 14 }, (_, i) => addDays(bizToday(s), i));
  if (!wiz.date) wiz.date = days.find(d => !s.offDays.includes(weekday(d))) || days[0];
  const tot = wizTotals(s);
  const free = tot.dur ? slots(s, wiz.barberId, wiz.date, tot.dur, wiz.moveId) : [];
  if (!free.some(x => x.start === wiz.start)) wiz.start = null;
  const last = db.bookings.find(b => db.mine.includes(b.id));
  const c = countryOf(s);
  return `<div class="card"><h1>${esc(dn(s, s.name))}</h1>
   <div>${stars(rating(id))} · ${where(s)}${s.address ? ' · ' + esc(dn(s, s.address)) : ''}</div>
   <div class="mut">${t('Open {from} to {to}', { from: time12(toMin(s.open)), to: time12(toMin(s.close)) })}</div>
   <div class="row"><a class="btn line sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery(s))}">${t('Map')}</a>
   ${s.phone ? `<a class="btn line sm" href="tel:${esc(s.phone)}">${t('Call')}</a><a class="btn line sm" target="_blank" rel="noopener" href="${waLink(s, s.phone)}">${t('WhatsApp')}</a>` : ''}
   <button class="btn line sm" data-act="share" data-id="${esc(id)}">${t('Share')}</button>
   <button class="btn line sm heart" data-act="fav" data-id="${esc(id)}" aria-pressed="${db.favs.includes(id)}">${icon('heart')} ${t('Favourite')}</button></div></div>
  ${wiz.moveId ? `<div class="card">${t('Change the services if you like, pick the new day and time, then confirm.')}</div>` : ''}
  <div class="card"><h2>${t('1. Services')}</h2>${mainServices(s).map(x => { const extra = addonsOf(s, x), on = wiz.services.includes(x.id);
    return svcRow(s, x, extra.length && !on ? t('{n} extras available', { n: extra.length }) : '') + (on && extra.length ? `<div class="addons"><p class="mut">${t('Add to it?')}</p>${extra.map(e => svcRow(s, e)).join('')}</div>` : ''); }).join('')}${customBox(tot)}</div>
  <div class="card"><h2>${ts(s, '2. {Staff}')}</h2><select data-on="barber" aria-label="${ts(s, '{Staff}')}">${opt('', ts(s, 'Any free {staff}'), wiz.barberId)}${s.barbers.filter(b => b.active).map(b => opt(b.id, dn(s, b.name), wiz.barberId)).join('')}</select></div>
  <div class="card"><h2>${t('3. Time')}</h2><div class="days">${days.map(d => `<button data-act="day" data-d="${d}" class="${d === wiz.date ? 'on' : ''}" ${s.offDays.includes(weekday(d)) ? 'disabled' : ''}>${dayName(d)}</button>`).join('')}</div>
   ${!tot.dur ? `<p class="mut">${t('Pick a service first.')}</p>` : !free.length ? `<p class="mut">${t('No free times on this day, try another one.')}</p>` :
    `<div class="slots">${free.map(x => `<button data-act="slot" data-t="${x.start}" class="${x.start === wiz.start ? 'on' : ''}">${time12(x.start)}${x.start >= 1440 ? ' 🌙' : ''}</button>`).join('')}</div>`}</div>
  <div class="card"><h2>${t('4. Confirm')}</h2><p><b>${t('Services: {n} · {min} min · {total}', { n: tot.sv.length, min: tot.dur, total: money(tot.total, s) })}</b> </p>
   <form data-form="book">${window.familyRow ? familyRow() : ''}<label>${t('Your name')}<input name="name" data-on="wname" required maxlength="40" value="${esc(wiz.name ?? last?.name)}" autocomplete="name"></label>
   ${typeOf(s).visit ? `<label>${t(typeOf(s).addressLabel || 'Your address')}<input name="address" data-on="waddress" required maxlength="150" value="${esc(wiz.address)}" autocomplete="street-address"></label>` : ''}
   <label>${t(typeOf(s).note || 'Notes (optional)')}<input name="note" data-on="wnote" maxlength="200" ${typeOf(s).needNote ? 'required' : ''} value="${esc(wiz.note)}"></label>
   <label>${t('Mobile number')}<input name="phone" data-on="wphone" required inputmode="tel" dir="ltr" value="${esc(wiz.phone ?? last?.phone)}" autocomplete="tel"></label>
   ${typeOf(s).estimate ? `<p class="mut">${t('Starting price, the final amount is set after inspection.')}</p>` : ''}
   ${(wiz.total = tot.total, couponField(s))}
   ${payChoice(s, tot.total)}
   <button class="btn acc" ${wiz.start === null ? 'disabled' : ''}>${t('Confirm booking')}</button></form></div>
  ${reviews.length ? `<div class="card"><h2>${t('Reviews')}</h2>${reviews.map(r => `<p><b>${esc(dn(s, r.name))}</b> ${'★'.repeat(r.stars)}<br>${esc(dn(s, r.text))}${window.replyOf && replyOf(r) ? `<br><span class="mut">↩ ${esc(replyOf(r))}</span>` : ''}</p>`).join('')}</div>` : ''}`;
}
ACT.day = el => { wiz.date = el.dataset.d; wiz.start = null; render(true); };
ACT.slot = el => { wiz.start = +el.dataset.t; render(true); };
ACT.share = async el => {
  const url = shopLink(el.dataset.id);
  try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); toast(t('Link copied')); } } catch (e) { /* المستخدم لغى المشاركة */ }
};
FORM.book = f => {
  const s = shopById(wiz.shopId), tot = wizTotals(s);
  const name = f.elements.name.value.trim(), phone = normPhone(f.elements.phone.value, s.country);
  if (!name) return toast(t('Enter your name'));
  if (!countryOf(s).phone.test(phone)) return toast(t('That mobile number is not valid'));
  if (!tot.dur || wiz.start === null) return toast(t('Pick a service and a time'));
  const address = (wiz.address || '').trim(), note = (wiz.note || '').trim();
  if (typeOf(s).visit && !address) return toast(t('Enter your address'));
  if (typeOf(s).needNote && !note) return toast(t('Fill in the drop-off details'));
  const slot = slots(s, wiz.barberId, wiz.date, tot.dur, wiz.moveId).find(x => x.start === wiz.start);
  if (!slot) { render(true); return toast(t('That time was just taken, pick another')); }
  const today = now(s).date;
  if (!wiz.moveId && db.bookings.filter(b => b.shopId === s.id && b.phone === phone && b.status === 'booked' && b.date >= today).length >= 3)
    return toast(t('You already have 3 open bookings with this number'));
  let b = db.bookings.find(x => x.id === wiz.moveId);
  const way = f.elements.pay.value, ref = (wiz.ref || '').trim();
  if (!b && needDeposit(s, tot.total, phone, way)) return;
  if (way && !ref) return toast(t('Enter the transfer reference'));
  const due = b ? 0 : depositDue(s, tot.total, phone);
  const prepay = way && payWays(s).includes(way) ? { method: way, ref, amount: due || tot.total } : null;
  if (b) Object.assign(b, movedServices(b, tot), { date: wiz.date, start: wiz.start, barberId: slot.barberId, name, phone, prepay: prepay || b.prepay, address: address || b.address, note: movedNote(b.note) });
  else {
    b = { id: uid(), code: uid().slice(-5).toUpperCase(), shopId: s.id, barberId: slot.barberId, date: wiz.date, start: wiz.start, dur: tot.dur, services: tot.sv.map(x => ({ ...x })), total: tot.total, name, phone, status: 'booked', source: 'online', prepay, deposit: due, address, note: withAsked(note) };
    Object.assign(b, demoOff(s, b.total)); db.bookings.push(b); db.mine.unshift(b.id);
  }
  save(); wiz = null; location.hash = '#/ok/' + b.id;
};

const barberName = (s, id) => dn(s, s.barbers.find(b => b.id === id)?.name || '');
function confirmation(id) {
  const b = db.bookings.find(x => x.id === id), s = b && shopById(b.shopId);
  if (!s) return `<div class="card">${t('Booking not found.')}</div>`;
  return `<div class="card booked"><h1>${t(b.deposit && !b.depositOk ? 'Waiting for your deposit to be confirmed' : 'Booked, your spot is saved.')}</h1>${b.deposit && !b.depositOk ? '' : '<img class="bigseal" src="brand/seal.webp" alt="">'}<div class="code">${esc(b.code)}</div>
   <p>${b.barberId ? t('{shop} with {barber}', { shop: esc(dn(s, s.name)), barber: esc(barberName(s, b.barberId)) }) : esc(dn(s, s.name))}<br>${dayName(b.date)} · ${time12(b.start)} ${b.start >= 1440 ? t('(after midnight)') : ''}<br>${serviceNames(s, b)} · ${money(b.total, s)}</p>
   <img class="ticket" data-ticket="${esc(b.id)}" alt="${t('Your booking ticket')}">
   <div class="row"><button class="btn acc" data-act="ticket-save" data-id="${esc(b.id)}">${t('Save the ticket')}</button><button class="btn" data-act="ics" data-id="${esc(b.id)}">${t('Add to calendar')}</button><a class="btn line" href="#/my">${t('My bookings')}</a></div></div>`;
}
/* توقيعنا في آخر أي رسالة بتطلع من الموقع */
function bookvoSign(text) { return `${text}\n${t('Booking through Bookvo')}`; }
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
ACT.ics = el => {
  const b = db.bookings.find(x => x.id === el.dataset.id), s = shopById(b.shopId), tz = countryOf(s).tz;
  const stamp = m => addDays(b.date, Math.floor(m / 1440)).replace(/-/g, '') + 'T' + hhmm(m).replace(':', '') + '00';
  const x = v => String(v).replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, ' ');
  download('bookvo.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bookvo//EN', 'BEGIN:VEVENT', `UID:${b.id}@bookvo`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=${tz}:${stamp(b.start)}`, `DTEND;TZID=${tz}:${stamp(b.start + b.dur)}`,
    `SUMMARY:${x(t('Appointment at {shop}', { shop: dn(s, s.name) }))}`, `DESCRIPTION:${x(t('Booking through Bookvo') + ' - ' + shopLink(s.id))}`, `LOCATION:${x(place(s.city) + ' ' + dn(s, s.address))}`, ...remindStages().flatMap(k => ['BEGIN:VALARM', 'TRIGGER:' + STAGES[k].ics, 'ACTION:DISPLAY', 'DESCRIPTION:reminder', 'END:VALARM']), 'END:VEVENT',
    'BEGIN:VEVENT', `UID:${b.id}-next@bookvo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${addDays(b.date, cycleOf(s)).replace(/-/g, '')}`,
    `SUMMARY:${x(t('Time to book again at {shop}', { shop: dn(s, s.name) }))}`, `DESCRIPTION:${x(t('Booking through Bookvo') + ' - ' + shopLink(s.id))}`, 'BEGIN:VALARM', 'TRIGGER:PT10H', 'ACTION:DISPLAY', 'DESCRIPTION:reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
};
let moveReady = true; // false في النسخة الحقيقية لحد ما update-11.sql يتشغل
function myBookings() {
  const list = db.mine.map(id => db.bookings.find(b => b.id === id)).filter(Boolean);
  if (!list.length) return `<div class="card">${t('You have no bookings yet.')} <a href="#/">${t('Find a shop')}</a></div>`;
  const ask = 'Notification' in window && Notification.permission === 'default' ? `<button class="btn acc sm" data-act="notify">${t('Turn on reminders on this device')}</button>` : '';
  return `<h1>${t('My bookings')}</h1>${upcomingBanner()}${remindCard()}<p>${ask}</p>` + list.map(b => {
    const s = shopById(b.shopId);
    return `<div class="card"><div class="row between"><h3>${esc(dn(s, s.name))}</h3>${tag(b.status)}</div>
     <p>${dayName(b.date)} · ${time12(b.start)} · ${serviceNames(s, b)} · ${money(b.total, s)} · ${t('code {code}', { code: esc(b.code) })}</p>${b.status === 'booked' && b.deposit ? `<p class="${b.depositOk ? 'good' : 'bad-t'}">${t(b.depositOk ? 'Deposit received, booking confirmed' : 'Waiting for your deposit to be confirmed')}</p>` : ''}<div class="row">
     ${b.status === 'booked' ? `<button class="btn acc sm" data-act="ticket" data-id="${esc(b.id)}">${t('Ticket')}</button>` : ''}
     ${b.status === 'booked' ? `<button class="btn sm" data-act="ics" data-id="${esc(b.id)}">${t('Add to calendar')}</button>` : ''}
     ${b.status === 'booked' ? `${modeOf(s) !== 'time' || !moveReady ? '' : `<button class="btn sm" data-act="move" data-id="${esc(b.id)}">${t('Change time')}</button>`}<button class="btn bad sm" data-act="cancel" data-id="${esc(b.id)}">${t('Cancel')}</button>` : ''}
     ${b.status === 'done' && !db.reviews.some(r => r.bookingId === b.id) ? `<button class="btn acc sm" data-act="review" data-id="${esc(b.id)}">${t('Rate')}</button>` : ''}
     ${b.status === 'booked' ? '' : `<button class="btn line sm" data-act="again" data-id="${esc(b.id)}">${t('Book again')}</button>`}</div></div>`;
  }).join('');
}
function rebook(b, move) {
  const s = shopById(b.shopId);
  if (modeOf(s) !== 'time') { wiz = null; location.hash = '#/shop/' + b.shopId; return; }
  wiz = { shopId: b.shopId, services: b.services.map(x => x.id).filter(id => move || s.services.some(v => v.id === id)), barberId: b.barberId, date: '', start: null, name: null, phone: null, moveId: move ? b.id : null };
  location.hash = '#/shop/' + b.shopId;
}
ACT.move = el => rebook(db.bookings.find(b => b.id === el.dataset.id), true);
ACT.again = el => rebook(db.bookings.find(b => b.id === el.dataset.id), false);
ACT.cancel = el => {
  const b = db.bookings.find(x => x.id === el.dataset.id);
  if (!confirm(t(b.prepay ? 'You already sent money for this booking. Contact the shop for a refund. Cancel anyway?' : 'Cancel this booking?'))) return;
  db.bookings.find(b => b.id === el.dataset.id).status = 'cancelled'; save(); render();
};
ACT.review = el => modal(`<h3>${t('Rate your visit')}</h3><form data-form="review" data-id="${esc(el.dataset.id)}"><label>${t('Rating')}<select name="stars">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select></label><label>${t('Your review')}<textarea name="text" maxlength="200"></textarea></label><button class="btn acc">${t('Send')}</button></form>`);
FORM.review = f => {
  const b = db.bookings.find(x => x.id === f.dataset.id);
  if (!b || b.status !== 'done' || db.reviews.some(r => r.bookingId === b.id)) return;
  db.reviews.push({ id: uid(), bookingId: b.id, shopId: b.shopId, name: b.name, stars: +f.elements.stars.value, text: f.elements.text.value.trim(), date: now(shopById(b.shopId)).date });
  save(); closeModal(); render(); toast(t('Thanks for your review'));
};
ACT['close-modal'] = closeModal;

/* ---------- التذكيرات ---------- */
const STAGES = { week: { min: 10080, ics: '-P7D', label: 'A week before' }, day: { min: 1440, ics: '-P1D', label: 'A day before' }, two: { min: 120, ics: '-PT2H', label: 'Two hours before' }, half: { min: 30, ics: '-PT30M', label: 'Half an hour before' } };
const remindStages = () => db.remind || Object.keys(STAGES);
const myUpcoming = () => db.mine.map(id => db.bookings.find(b => b.id === id)).filter(b => b && b.status === 'booked').map(b => ({ b, s: shopById(b.shopId) })).filter(o => o.s);
function upcomingBanner() {
  const soon = myUpcoming().filter(({ b, s }) => { const left = minutesLeft(b, s); return left > 0 && left <= 10080; })
    .map(({ b, s }) => { const left = minutesLeft(b, s), title = left <= 120 ? t('Your booking is in less than two hours') : left <= 1440 ? t('Your booking is within a day') : t('{n} days left until your booking', { n: Math.ceil(left / 1440) });
      return `<div class="card remind" role="status">${icon('bell')}<div><b>${title}</b><br>${esc(dn(s, s.name))} · ${whenText(b)}</div></div>`; });
  return soon.concat(nextVisits().map(({ b, s }) => `<div class="card remind" role="status">${icon('calendar')}<div><b>${joke(s)}</b><br><span class="mut">${esc(dn(s, s.name))} · ${t('Last time: {day}', { day: dayName(b.date) })}</span></div><button class="btn acc sm" data-act="again" data-id="${esc(b.id)}">${t('Book again')}</button></div>`)).join('');
}
/* آخر زيارة لكل مكان عدى عليها مدة التكرار ومفيش حجز جديد */
function nextVisits() {
  const mine = db.mine.map(id => db.bookings.find(b => b.id === id)).filter(b => b && !['cancelled', 'noshow'].includes(b.status));
  const last = {};
  mine.forEach(b => { if (!last[b.shopId] || b.date > last[b.shopId].date) last[b.shopId] = b; });
  return Object.values(last).map(b => ({ b, s: shopById(b.shopId) })).filter(({ b, s }) => s && dayIndex(now(s).date) - dayIndex(b.date) >= cycleOf(s) - 3).slice(0, 3);
}
function notifyDue() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  for (const { b, s } of myUpcoming()) {
    const left = minutesLeft(b, s), due = remindStages().filter(k => left > 0 && left <= STAGES[k].min);
    const key = due.sort((a, z) => STAGES[a].min - STAGES[z].min)[0];
    if (!key || db.sent?.[b.id + key]) continue;
    systemNote(BRAND, `${dn(s, s.name)} · ${whenText(b)}`); (db.sent ||= {})[b.id + key] = true; save();
  }
}
function remindCard() {
  return `<div class="card"><h3>${t('When should we remind you?')}</h3><div class="row">${Object.entries(STAGES).map(([k, v]) => `<label class="chipbox"><input type="checkbox" data-on="remind" value="${k}" ${remindStages().includes(k) ? 'checked' : ''}> ${t(v.label)}</label>`).join('')}</div>
    <p class="mut">${t('Add a booking to your calendar and your phone reminds you at these times, even when the site is closed.')}</p></div>`;
}
ACT.notify = async () => { await Notification.requestPermission(); notifyDue(); render(true); };

/* ---------- التنقل والأحداث ---------- */
/* النصوص الثابتة في index.html واتجاه الصفحة */
function applyShell() {
  const root = document.documentElement;
  root.lang = lang; root.dir = LANGS[lang].dir;
  document.title = `${BRAND} | ${t('Book your appointment')}`;
  document.querySelectorAll('[data-ic]').forEach(el => el.innerHTML = icon3d(el.dataset.ic));
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
  const where_ = document.querySelector('[data-land]');
  if (where_) where_.textContent = place(COUNTRIES[view.country || DEFAULT_COUNTRY].name);
  const land = $('#land');
  land.setAttribute('aria-label', t('Country'));
  land.innerHTML = worldOptions(view.country || DEFAULT_COUNTRY);
  const sel = $('#lang');
  sel.setAttribute('aria-label', t('Language'));
  sel.innerHTML = Object.entries(LANGS).map(([k, v]) => opt(k, v.label, lang)).join('');
}
/* مصر الأول، وبعدها كل الدول بالترتيب الأبجدي */
function worldOptions(selected) {
  const names = new Intl.DisplayNames([document.documentElement.lang || 'ar'], { type: 'region' }), name = code => COUNTRIES[code] ? place(COUNTRIES[code].name) : names.of(code);
  const rest = WORLD.filter(c => !COUNTRIES[c]).map(c => [c, name(c)]).sort((a, b) => a[1].localeCompare(b[1], document.documentElement.lang));
  return [...Object.keys(COUNTRIES).map(c => [c, name(c)]), ...rest].map(([c, n]) => opt(c, `${flagOf(c)} ${n}`, selected)).join('');
}
/* دولة لسه مافيهاش أماكن: نقول للعميل بوضوح ونفضل على مصر */
function noPlacesYet(code) {
  toast(t('No places in {name} yet. You will see places in Egypt.', { name: new Intl.DisplayNames([document.documentElement.lang || 'ar'], { type: 'region' }).of(code) }));
}
function render(keepScroll) {
  const [, page, arg] = location.hash.split('/');
  const y = scrollY, app = $('#app'), days = $('.days', app)?.scrollLeft;
  document.querySelectorAll('.top nav a').forEach(a => a.getAttribute('href').slice(2) === (['my', 'owner', 'services'].includes(page) ? page : '') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  app.innerHTML = Object.hasOwn(ROUTES, page) ? ROUTES[page](arg) : page === 'shop' ? shopPage(arg) : page === 'ok' ? confirmation(arg) : page === 'my' ? myBookings() : page === 'owner' ? ownerPage(arg) : home();
  if (keepScroll) { scrollTo(0, y); if ($('.days', app)) $('.days', app).scrollLeft = days || 0; }
}
async function start() {
  initLang();
  await load();
  applyShell();
  addEventListener('hashchange', () => { closeModal(); render(); scrollTo(0, 0); });
  addEventListener('storage', e => { if (e.key === KEY) load().then(() => render(true)); });
  document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el) ACT[el.dataset.act]?.(el); });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); FORM[f.dataset.form]?.(f); } });
  const changed = e => {
    const k = e.target.dataset.on; if (!k) return;
    const v = e.target.value;
    if (k === 'q') { if (e.type === 'input') { view.q = v; $('#results').innerHTML = shopCards(); } return; } // change عند الخروج من الخانة كان بيضيّع أول ضغطة
    if (k === 'wref') { wiz.ref = v; return; }
    if (k === 'wcoupon') { wiz.coupon = v; wiz.off = 0; return; }
    if (k === 'waddress') { wiz.address = v; return; }
    if (k === 'wnote') { wiz.note = v; return; }
    if (k === 'wname') { wiz.name = v; return; }
    if (k === 'wphone') { wiz.phone = v; return; }
    if (e.type !== 'change') return;
    if (k === 'wdate') { if (v >= now(shopById(wiz.shopId)).date) wiz.date = v; render(true); }
    else if (k === 'wdays') { wiz.days = +v; render(true); }
    else if (k === 'wseats') { wiz.seats = +v; render(true); }
    else if (k === 'wpick') { wiz.pick = v; render(true); }
    else if (k === 'remind') { db.remind = [...document.querySelectorAll('[data-on=remind]:checked')].map(x => x.value); save(); }
    else if (k === 'land') { if (COUNTRIES[v]) { view.country = v; view.gov = view.city = ''; location.hash = '#/'; render(); } else { noPlacesYet(v); document.querySelectorAll('[data-on=land]').forEach(x => x.value = view.country || DEFAULT_COUNTRY); } }
    else if (k === 'lang') { setLang(v); closeModal(); applyShell(); render(true); }
    else if (k === 'svc') { wiz.services = e.target.checked ? [...wiz.services, v] : wiz.services.filter(x => x !== v); render(true); }
    else if (k === 'barber') { wiz.barberId = v; render(true); }
    else if (k === 'wpay') { wiz.pay = v; render(true); }
    else if (k === 'country') { view.country = v; view.gov = view.city = ''; render(true); }
    else if (k === 'gov') { view.gov = v; view.city = ''; render(true); }
    else if (k === 'city' || k === 'sort') { view[k] = v; render(true); }
    else if (k === 'regCountry' || k === 'regGov') {
      const f = e.target.form, regions = countryOf({ country: f.elements.country?.value }).regions;
      if (k === 'regCountry') f.elements.gov.innerHTML = options(Object.keys(regions));
      f.elements.city.innerHTML = options(regions[f.elements.gov.value] || []);
    }
    else if (k !== 'restore') ownerChange(k, v);
  };
  document.addEventListener('input', changed);
  document.addEventListener('change', changed);
  render();
  notifyDue(); setInterval(notifyDue, 60000);
}
