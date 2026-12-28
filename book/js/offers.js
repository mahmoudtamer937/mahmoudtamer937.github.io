/* عروض النهارده: كود خصم صاحب المكان اختار يعرضه للناس، لحجز ميعاد النهارده بس. */
let offersReady = true; // false لو القاعدة لسه من غير update-9.sql
let cloudOffers = null; // cloud.js بيملاها من القاعدة

/* النسخة التجريبية: عرضين كمثال (البيانات بتتحمّل بعد الملف ده، فبنضيفهم أول ما حد يسأل) */
function demoOffers() {
  db.shops.filter(s => s.demo).slice(0, 2).forEach((s, i) => {
    const code = 'TODAY' + [20, 15][i], c = (s.coupons ||= []).find(x => x.code === code);
    if (c) Object.assign(c, { until: bizToday(s), is_offer: true }); else s.coupons.push({ id: uid(), code, percent: [20, 15][i], until: bizToday(s), active: true, is_offer: true });
  });
  return db.shops.flatMap(s => (s.coupons || []).filter(c => c.is_offer && c.active && c.until === bizToday(s)).map(c => ({ shopId: s.id, code: c.code, percent: c.percent })));
}
const offersList = () => cloudOffers || (db ? demoOffers() : []);
function offerOf(s) { return offersReady ? offersList().filter(o => o.shopId === s.id).sort((a, b) => b.percent - a.percent)[0] : null; }

/* خانة واحدة في الصفحة الرئيسية، وكل العروض في صفحة لوحدها عشان الرئيسية ما تتزحمش */
const offerShops = () => offersReady ? db.shops.filter(s => typeOf(s).live && s.approved !== false && (!view.country || s.country === view.country)).map(s => ({ s, o: offerOf(s) })).filter(x => x.o).sort((a, b) => b.o.percent - a.o.percent) : [];
function offersStrip() {
  if (!offersReady) return '';
  const n = offerShops().length;
  return `<a class="offers-door" href="#/offers"><b>${t('Today’s offers')}</b><span>${n ? t('Offers now: {n}', { n }) : t('No offers right now')}</span></a>`;
}
ROUTES.offers = () => {
  const list = offerShops();
  return `<p><a class="btn line sm" href="#/">${t('Back')}</a></p><h2>${t('Today’s offers')}</h2>${list.length ? `<div class="offers-list">${list.map(({ s, o }) => `<a class="offer" href="#/shop/${esc(s.id)}"><b>${t('{n}% off', { n: o.percent })}</b><span>${esc(dn(s, s.name))}</span><small>${t(typeOf(s).label)}</small><small>${where(s)}</small></a>`).join('')}</div>` : `<div class="card">${t('No offers right now')}</div>`}`;
};

/* الخصم بيتكتب لوحده لما اليوم المختار هو النهارده، وبيتشال لو اتغير */
function autoOffer(s) {
  const o = offerOf(s), today = !!o && wiz.date === bizToday(s);
  if (today && !wiz.coupon) Object.assign(wiz, { coupon: o.code, off: o.percent, auto: true });
  else if (!today && wiz.auto) Object.assign(wiz, { coupon: '', off: 0, auto: false });
  return !o ? '' : `<p class="good">🏷️ ${t('Today’s offer: {n}% off if you book for today.', { n: o.percent })}</p>`;
}
{
  const base = couponField;
  couponField = s => { const note = autoOffer(s); return note + base(s); };
}

/* حجز لحد من العيلة: الأسامي محفوظة على الجهاز ده */
const family = () => { try { return JSON.parse(localStorage.getItem('bookvo.family')) || []; } catch (e) { return []; } };
const saveFamily = list => { try { localStorage.setItem('bookvo.family', JSON.stringify(list)); } catch (e) { /* التخزين مقفول */ } };
function familyRow() {
  if (wiz.moveId) return '';
  const chip = (who, label) => `<button type="button" data-act="who" data-who="${esc(who)}" class="${(wiz.who || '') === who ? 'on' : ''}">${label}</button>`;
  return `<div class="family"><span class="mut">${t('Who is the booking for?')}</span><div class="row">${chip('', t('Me'))}${family().map(n => chip(n, esc(n))).join('')}${chip('+', t('+ Family member'))}</div>
    ${wiz.who === '+' ? `<p class="mut">${t('Write their name below. We will remember it for next time.')}</p>` : wiz.who ? `<button type="button" class="btn line sm" data-act="who-del">${t('Remove this name')}</button>` : ''}</div>`;
}
ACT.who = el => {
  const mine = db.bookings.filter(b => db.mine.includes(b.id) && !family().includes(b.name))[0]?.name || '';
  wiz.who = el.dataset.who;
  wiz.name = wiz.who === '+' ? '' : wiz.who || mine;
  render(true);
  if (wiz.who === '+') document.querySelector('[name=name]')?.focus();
};
ACT['who-del'] = () => { saveFamily(family().filter(n => n !== wiz.who)); wiz.who = ''; wiz.name = null; render(true); };
let newMember = '';
document.addEventListener('submit', e => {
  if (['book', 'other'].includes(e.target.dataset.form)) newMember = wiz?.who === '+' ? e.target.elements.name.value.trim() : '';
}, true);
addEventListener('hashchange', () => {
  if (newMember && location.hash.startsWith('#/ok/')) saveFamily([newMember, ...family().filter(n => n !== newMember)].slice(0, 6));
  if (location.hash.startsWith('#/ok/')) newMember = '';
});
addEventListener('DOMContentLoaded', () => { if (db) render(); });
