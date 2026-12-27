/* ابعت ملاحظتك، تنبيه الحجز الجديد، قايمة الانتظار، وإحصائيات الزيارات.
   الدوال اللي بتحفظ هنا للنسخة التجريبية، و cloud.js بيبدلها. */
let extrasReady = true; // false لو القاعدة لسه من غير update-6.sql

/* ---------- ابعت ملاحظتك ---------- */
let sendFeedback = async (body, contact) => { (db.feedback ||= []).push({ id: uid(), body, contact }); save(); };
ACT.feedback = () => modal(`<h2>${t('Send feedback')}</h2><form data-form="feedback">
  <label>${t('What happened, or what would you like?')}<textarea name="body" rows="4" minlength="3" maxlength="1000" required></textarea></label>
  <label>${t('Your number or email (optional)')}<input name="contact" maxlength="100" dir="ltr"></label><button class="btn acc">${t('Send')}</button></form>`);
FORM.feedback = async f => {
  const body = f.elements.body.value.trim();
  if (body.length < 3) return toast(t('Write a few words first'));
  try { await sendFeedback(body, f.elements.contact.value.trim()); closeModal(); toast(t('Got it, thanks!')); }
  catch (e) { toast(t('Could not reach the server, try again')); }
};

/* ---------- قايمة الانتظار ---------- */
let joinWaitlist = async (s, day, name, phone) => {
  s.waitlist ||= [];
  if (!s.waitlist.some(w => w.day === day && w.phone === phone)) s.waitlist.push({ id: uid(), day, name, phone });
  save();
};
let removeWait = async (s, id) => { s.waitlist = s.waitlist.filter(w => w.id !== id); save(); };
const waitBox = (s, day) => !extrasReady ? '' : `<form data-form="wait" data-id="${esc(s.id)}" data-day="${esc(day)}" class="waitbox">
  <b>${t('Want this day? Leave your number and the place will call if someone cancels.')}</b>
  <label>${t('Your name')}<input name="name" maxlength="40" required value="${esc(wiz.name)}"></label>
  <label>${t('Mobile number')}<input name="phone" required inputmode="tel" dir="ltr" value="${esc(wiz.phone)}"></label>
  <button class="btn line">${t('Put me on the waiting list')}</button></form>`;
FORM.wait = async f => {
  const s = shopById(f.dataset.id), name = f.elements.name.value.trim(), phone = normPhone(f.elements.phone.value, s.country);
  if (!name) return toast(t('Enter your name'));
  if (!countryOf(s).phone.test(phone)) return toast(t('That mobile number is not valid'));
  try { await joinWaitlist(s, f.dataset.day, name, phone); f.outerHTML = `<p class="good">${t("You're on the list")}</p>`; }
  catch (e) { toast(t('Could not reach the server, try again')); }
};
/* الفورم بيظهر لما اليوم يبقى مليان */
function withWaitlist(html, s) {
  const mode = modeOf(s);
  if (mode === 'time') {
    const full = t('No free times on this day, try another one.'), end = `${full}</p>`;
    return html.includes(end) ? html.replace(end, () => end + waitBox(s, wiz.date)) : html;
  }
  let day = null;
  if (mode === 'daily') { if (s.services.length && mainServices(s).every(x => unitsFree(s, x, wiz.date, wiz.days) < 1)) day = wiz.date; }
  else { const next = s.trips.filter(x => x.date > now(s).date).sort((a, b) => a.date.localeCompare(b.date));
    if (next.length && next.every(x => seatsLeft(s, x) < wiz.seats)) day = next[0].date; }
  return day ? html + `<div class="card">${waitBox(s, day)}</div>` : html;
}

/* ---------- الزيارات ---------- */
let countView = s => { const day = now(s).date; (s.views ||= {})[day] = (s.views[day] || 0) + 1; save(); };
const seen = new Set();
{
  const base = shopPage;
  shopPage = id => {
    const html = base(id), s = shopById(id);
    if (!s) return html;
    if (extrasReady && !seen.has(id) && sessionStorage.getItem('miaadak.owner') !== id) { seen.add(id); countView(s); }
    return withWaitlist(html, s);
  };
}
function statsCard(s) {
  if (!extrasReady) return '';
  const today = now(s).date;
  const rows = [7, 30].map(n => {
    const from = addDays(today, 1 - n), views = sum(Object.entries(s.views || {}).filter(([d]) => d >= from), ([, v]) => v);
    const booked = db.bookings.filter(b => b.shopId === s.id && (b.online || b.source === 'online') && b.status !== 'cancelled' && (b.made || b.date) >= from).length;
    return [t('Last {n} days', { n }), views, booked, views ? Math.min(100, Math.round(booked / views * 100)) + '%' : '—'];
  });
  return `<div class="card"><h3>${t('Page visits')}</h3>${table([t('Period'), t('Visits to your page'), t('Online bookings'), t('Booked out of visits')], rows)}
    <p class="mut">${t('Counted once per visit. Your own visits are not counted.')}</p></div>`;
}
{ const base = PAGES.grow; PAGES.grow = (s, today) => statsCard(s) + base(s, today); }

/* ---------- لوحة صاحب المكان: التنبيهات وقايمة الانتظار ---------- */
async function systemNote(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body }); else new Notification(title, { body });
  } catch (e) { /* المتصفح مش بيدعم الإشعار */ }
}
function beep() {
  try {
    const a = new AudioContext();
    [0, .18].forEach((at, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = i ? 1175 : 880; g.gain.setValueAtTime(.12, a.currentTime + at);
      g.gain.exponentialRampToValueAtTime(.001, a.currentTime + at + .16); o.connect(g).connect(a.destination); o.start(a.currentTime + at); o.stop(a.currentTime + at + .17); });
    setTimeout(() => a.close(), 800);
  } catch (e) { /* من غير صوت */ }
}
function announce(list) {
  const text = list.map(x => x.name).join('، ');
  beep(); toast(t('New booking: {name}', { name: text })); systemNote(t('New booking'), text);
}
ACT.alerts = async () => { await Notification.requestPermission(); beep(); render(true); };
{
  const base = PAGES.today;
  PAGES.today = s => {
    const today = bizToday(s), list = extrasReady ? (s.waitlist || []).filter(w => w.day >= today).sort((a, b) => a.day.localeCompare(b.day)) : [];
    const ask = 'Notification' in window && Notification.permission === 'default' ? `<p><button class="btn line sm" data-act="alerts">${t('Turn on booking alerts')}</button></p>` : '';
    const wait = !list.length ? '' : `<div class="card"><h3>${t('Waiting list')}</h3>${list.map(w => `<div class="row between"><span>${esc(w.name)} · ${dayName(w.day)}</span><span class="row">
      <a class="btn sm" target="_blank" rel="noopener" href="${waLink(s, w.phone)}?text=${encodeURIComponent(t('Hi {name}, a time opened up at {shop}. Book here: {link}', { name: w.name, shop: dn(s, s.name), link: shopLink(s.id) }))}">${t('WhatsApp')}</a>
      <button class="btn bad sm" data-act="del-wait" data-id="${esc(w.id)}">${t('Delete')}</button></span></div>`).join('')}</div>`;
    return ask + base(s) + wait;
  };
}
ACT['del-wait'] = async el => { await removeWait(me(), el.dataset.id).catch(() => toast(t('Could not reach the server, try again'))); render(true); };
