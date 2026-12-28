/* لوحة صاحب المكان: ٦ خانات رئيسية، وكل خانة جواها تبويباتها. */
let recordsReady = true; // false لو القاعدة لسه من غير update-10.sql

const SECTIONS = [
  ['bookings', 'Bookings', ['today', 'week'], '<path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4"/>'],
  ['people', 'Clients', ['clients', 'reviews'], '<circle cx="12" cy="8" r="4"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'],
  ['team', 'Team', ['barbers', 'attendance'], '<circle cx="9" cy="9" r="3"/><circle cx="17" cy="10" r="2.500"/><path d="M3 20c.6-3.500 3-5 6-5s5.400 1.500 6 5M15.500 15c3 0 5 1.500 5.500 4.500"/>'],
  ['account', 'The accountant', ['books', 'close', 'money', 'debts', 'invoices', 'stock', 'yearly', 'reports'], '<path d="M6 3h12v18H6zM9 7h6M9 11h1M14 11h1M9 14h1M14 14h1M9 17h6"/>'],
  ['market', 'Marketing', ['grow', 'coupons', 'friends', 'sources'], '<path d="M4 10v4h4l8 5V5l-8 5zM19 9v6"/>'],
  ['place', 'My place', ['settings', 'photos', 'holidays'], '<path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6"/>']
];
Object.assign(TABS, { week: 'The week', reviews: 'Reviews', attendance: 'Attendance and leave', debts: 'Credit (owed to you)', invoices: 'Invoices', coupons: 'Offers and codes', friends: 'Invite and birthdays', sources: 'Where clients come from', holidays: 'Days off' });

function ownerNav(s, tab) {
  const shown = k => k in TABS && !(k === 'attendance' && typeOf(s).resource);
  const current = SECTIONS.find(x => x[2].includes(tab)) || SECTIONS[0];
  const name = k => k === 'barbers' ? t(typeOf(s).accounts) : t(TABS[k]);
  return `<nav class="sections">${SECTIONS.map(([id, label, tabs, art]) => `<a href="#/owner/${tabs[0]}" class="${id === current[0] ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg><span>${t(label)}</span></a>`).join('')}</nav>
    <nav class="tabs">${current[2].filter(shown).map(k => `<a href="#/owner/${k}" class="${k === tab ? 'on' : ''}">${name(k)}</a>`).join('')}</nav>`;
}

/* ---------- سجلات صاحب المكان (آجل، مصروفات ثابتة، حضور...) ---------- */
const records = (s, kind) => (db.records ||= []).filter(r => r.shopId === s.id && r.kind === kind);
const addRecord = (s, kind, data) => (db.records ||= []).push({ id: uid(), shopId: s.id, kind, data });
const dropRecord = id => { db.records = db.records.filter(r => r.id !== id); };
const myRecord = id => db.records.find(r => r.id === id && r.shopId === me()?.id);
const needsUpdate = () => `<div class="card"><p>${t('This feature needs the latest database update.')}</p></div>`;
const gated = page => (s, today) => recordsReady ? page(s, today) : needsUpdate();
ACT['del-record'] = el => { if (myRecord(el.dataset.id) && confirm(t('Delete this?'))) { dropRecord(el.dataset.id); done(); } };
const removeButton = id => `<button class="btn line sm" data-act="del-record" data-id="${esc(id)}" aria-label="${t('Delete')}">✕</button>`;
const staffName = (s, id) => esc(barberName(s, id));
const phoneField = (name = 'phone') => field('Mobile', `name="${name}" inputmode="tel" dir="ltr" maxlength="15"`);
const waButton = (s, phone, text, label) => !phone ? '' : `<a class="btn line sm" target="_blank" rel="noopener" href="${waLink(s, phone)}?text=${encodeURIComponent(bookvoSign(text))}">${t(label)}</a>`;
const monthStart = d => d.slice(0, 8) + '01';

/* ---------- الأسبوع ---------- */
PAGES.week = s => `${datePick('date', 'Starting from')}${Array.from({ length: 7 }, (_, i) => addDays(ov.date, i)).map(d => {
  const list = db.bookings.filter(b => b.shopId === s.id && b.date === d && !b.busy && !['cancelled', 'noshow'].includes(b.status)).sort((a, b) => a.start - b.start);
  const shut = records(s, 'closed').some(r => r.data.date === d) || s.offDays.includes(weekday(d));
  return `<div class="card week-day"><div class="row between"><h3>${dayName(d)}</h3><span class="mut">${shut ? t('Day off') : t('{n} bookings', { n: list.length })}</span></div>${list.map(b => `<p><b>${time12(b.start)}</b> · ${esc(b.name)} · ${serviceNames(s, b)}</p>`).join('')}</div>`;
}).join('')}`;

/* ---------- الآجل ---------- */
PAGES.debts = gated(s => {
  const all = records(s, 'debt'), open = all.filter(r => !r.data.paidOn);
  return `<div class="stats">${stat(t('Owed to you'), cash(sum(open, r => r.data.amount)))}${stat(t('People'), open.length)}</div>
  <div class="card"><h3>${t('New credit')}</h3><form data-form="debt">${field('Client name', 'name="name" required maxlength="40"')}${phoneField()}${field('Amount', 'name="amount" inputmode="decimal" required')}${field('Details', 'name="note" maxlength="60"')}<button class="btn">${t('Record')}</button></form></div>
  ${open.map(({ id, data: d }) => `<div class="card"><div class="row between"><b>${esc(d.name)}</b><b>${cash(d.amount)}</b></div><p class="mut">${d.date}${d.note ? ' · ' + esc(d.note) : ''}</p><div class="row"><button class="btn sm" data-act="debt-paid" data-id="${esc(id)}">${t('Collected')}</button>${waButton(s, d.phone, t('Hi {name}, a friendly reminder of {amount} for {shop}.', { name: d.name, amount: cash(d.amount), shop: dn(s, s.name) }), 'Remind on WhatsApp')}${removeButton(id)}</div></div>`).join('')}
  ${all.length > open.length ? `<div class="card"><h3>${t('Collected before')}</h3>${table([t('Name'), t('Amount'), t('Day')], all.filter(r => r.data.paidOn).slice(-20).reverse().map(r => [esc(r.data.name), cash(r.data.amount), r.data.paidOn]))}</div>` : ''}
  <p class="mut">${t('Credit is a separate notebook: money collected here is not added to the day accounts.')}</p>`;
});
FORM.debt = f => {
  const s = me(), e = f.elements, amount = num(e.amount.value), name = e.name.value.trim();
  if (!name || !(amount > 0)) return toast(t('Check the details'));
  addRecord(s, 'debt', { name, phone: e.phone.value ? normPhone(e.phone.value, s.country) : '', amount, note: e.note.value.trim(), date: bizToday(s) });
  done('Recorded');
};
ACT['debt-paid'] = el => { const r = myRecord(el.dataset.id); if (r) { r.data = { ...r.data, paidOn: bizToday(me()) }; done('Saved'); } };

/* ---------- المصروفات الثابتة: بتتسجل لوحدها كل شهر ---------- */
function postFixed(s) {
  if (!recordsReady) return;
  const today = bizToday(s), month = today.slice(0, 7), last = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate();
  if (isClosed(s.id, today)) return;
  let posted = false;
  for (const r of records(s, 'fixed')) {
    if (r.data.last === month || Math.min(r.data.day, last) > +today.slice(8)) continue;
    db.moves.push({ id: uid(), shopId: s.id, date: today, type: 'expense', amount: r.data.amount, barberId: '', note: r.data.name });
    r.data = { ...r.data, last: month }; posted = true;
  }
  if (posted) save();
}
const fixedCard = s => !recordsReady ? '' : `<div class="card"><h3>${t('Fixed monthly expenses')}</h3><p class="mut">${t('Rent, electricity and the like: recorded by itself on its day every month.')}</p>
  ${table([t('For what?'), t('Amount'), t('Day of month'), ''], records(s, 'fixed').map(r => [esc(r.data.name), cash(r.data.amount), r.data.day, removeButton(r.id)]))}
  <form data-form="fixed">${field('For what?', 'name="name" required maxlength="40"')}${field('Amount', 'name="amount" inputmode="decimal" required')}${field('Day of month', 'name="day" inputmode="numeric" value="1" required')}<button class="btn">${t('Add')}</button></form></div>`;
FORM.fixed = f => {
  const e = f.elements, amount = num(e.amount.value), day = num(e.day.value), name = e.name.value.trim();
  if (!name || !(amount > 0) || !(day >= 1 && day <= 31)) return toast(t('Check the details'));
  addRecord(me(), 'fixed', { name, amount, day, last: '' }); done('Saved');
};

/* ---------- هدف الشهر ---------- */
const goalCard = (s, today) => {
  if (!recordsReady) return '';
  const goal = records(s, 'goal')[0]?.data.amount || 0, got = statement(s, monthStart(today), today).revenue, pct = goal ? Math.min(100, Math.round(got / goal * 100)) : 0;
  return `<div class="card"><h3>${t('Monthly goal')}</h3>${goal ? `<p>${t('{got} of {goal} ({n}%)', { got: cash(got), goal: cash(goal), n: pct })}</p><div class="meter"><i style="width:${pct}%"></i></div>` : `<p class="mut">${t('Set the income you want this month and follow it.')}</p>`}
    <form data-form="goal" class="row"><input name="amount" inputmode="decimal" required aria-label="${t('Monthly goal')}" value="${goal || ''}"><button class="btn line sm">${t('Save')}</button></form></div>`;
};
FORM.goal = f => {
  const s = me(), amount = num(f.elements.amount.value), r = records(s, 'goal')[0];
  if (!(amount > 0)) return toast(t('Check the numbers'));
  if (r) r.data = { amount }; else addRecord(s, 'goal', { amount });
  done('Saved');
};

/* ---------- الفواتير ---------- */
PAGES.invoices = s => {
  const list = db.bookings.filter(b => b.shopId === s.id && b.status === 'done' && b.date >= ov.from && b.date <= ov.to).sort((a, b) => (b.date + b.start).localeCompare?.(a.date + a.start) || 0).slice(-30).reverse();
  return `${range()}${list.length ? list.map(b => `<div class="card"><div class="row between"><b>${esc(b.name)}</b><b>${cash(b.total)}</b></div><p class="mut">${dayName(b.date)} · ${serviceNames(s, b)}</p><button class="btn sm" data-act="invoice" data-id="${esc(b.id)}">${t('Invoice')}</button></div>`).join('') : `<div class="card">${t('Invoices appear here after you check out a client.')}</div>`}`;
};
ACT.invoice = el => {
  const id = esc(el.dataset.id);
  modal(`<img class="ticket" data-invoice="${id}" alt="${t('Invoice')}"><div class="row"><button class="btn acc" data-act="invoice-save" data-id="${id}">${t('Save')}</button><button class="btn line" data-act="invoice-share" data-id="${id}">${t('Share')}</button></div>`);
};
async function invoiceCanvas(id) {
  const b = db.bookings.find(x => x.id === id), s = shopById(b.shopId), rtl = LANGS[lang].dir === 'rtl';
  const W = 1200, H = 620 + b.services.length * 62;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), X = x => rtl ? x : W - x;
  await Promise.all(['700 60px Amiri', '400 40px Amiri'].map(f => document.fonts.load(f, 'احجز Book'))).catch(() => {});
  await Promise.all([sealArt.decode(), wordArt.decode()]).catch(() => {});
  g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#d9ccb2'; g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48);
  g.direction = LANGS[lang].dir;
  const text = (v, x, y, size, weight, fill, max, align = 'start') => { g.textAlign = align; g.fillStyle = fill; let n = size; do { g.font = `${weight} ${n}px Amiri, serif`; n -= 2; } while (g.measureText(v).width > max && n > 18); g.fillText(v, X(x), y); };
  const rule = y => { g.beginPath(); g.moveTo(70, y); g.lineTo(W - 70, y); g.stroke(); };
  text(dn(s, s.name), 1130, 130, 66, 700, '#3a2c20', 620);
  text([s.address && dn(s, s.address), place(s.city), s.phone].filter(Boolean).join('  ·  '), 1130, 182, 30, 400, '#7d6a55', 620);
  const at = x => rtl ? x : W - x;
  if (sealArt.naturalWidth) g.drawImage(sealArt, at(70) - (rtl ? 0 : 92), 70, 92, 92);
  if (wordArt.naturalWidth) g.drawImage(wordArt, at(182) - (rtl ? 0 : 190), 100, 190, 34);
  rule(224);
  text(t('Invoice') + '  ' + b.code, 1130, 290, 40, 700, '#8a6a2f', 500);
  text(`${b.name}  ·  ${dayName(b.date)}`, 70, 290, 32, 400, '#3a2c20', 520, 'end');
  let y = 370;
  for (const x of b.services) { text(dn(s, x.name), 1130, y, 38, 400, '#3a2c20', 700); text(cash(x.price), 70, y, 38, 400, '#3a2c20', 250, 'end'); y += 62; }
  rule(y - 20); y += 46;
  const extra = [b.pay?.discount && `${t('Discount')}: ${cash(b.pay.discount)}`, b.pay?.tip && `${t('Tips')}: ${cash(b.pay.tip)}`, b.pay?.method && `${t('Payment method')}: ${t(METHODS[b.pay.method] || b.pay.method)}`].filter(Boolean).join('     ');
  text(extra, 1130, y, 30, 400, '#7d6a55', 700);
  text(`${t('Total')}: ${cash(b.total)}`, 70, y + 8, 52, 700, '#3a2c20', 380, 'end');
  text(t('Booking through Bookvo'), W / 2 + (rtl ? 0 : 0), H - 60, 28, 400, '#8a6a2f', 500, 'center');
  return c;
}
const invoiceBlob = async id => new Promise(async ok => (await invoiceCanvas(id)).toBlob(ok, 'image/png'));
const invoiceName = id => `invoice-${db.bookings.find(x => x.id === id).code}.png`;
ACT['invoice-save'] = async el => download(invoiceName(el.dataset.id), await invoiceBlob(el.dataset.id), 'image/png');
ACT['invoice-share'] = async el => {
  const file = new File([await invoiceBlob(el.dataset.id)], invoiceName(el.dataset.id), { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
  else download(file.name, file, 'image/png');
};
new MutationObserver(() => document.querySelectorAll('img[data-invoice]:not([data-drawn])').forEach(async img => {
  img.dataset.drawn = '1';
  try { img.src = (await invoiceCanvas(img.dataset.invoice)).toDataURL('image/png'); img.style.aspectRatio = 'auto'; } catch (e) { img.remove(); }
})).observe(document.body, { childList: true, subtree: true });

/* ---------- الحضور والأجازات، وأحسن موظف ---------- */
const onLeave = (shopId, barberId, date) => (db.records || []).some(r => r.shopId === shopId && r.kind === 'leave' && r.data.barberId === barberId && date >= r.data.from && date <= r.data.to);
PAGES.attendance = gated(s => {
  const today = bizToday(s), team = s.barbers.filter(b => b.active), month = records(s, 'att').filter(r => r.data.date >= monthStart(today));
  return `<div class="card"><h3>${t('Attendance today')}</h3>${team.map(b => { const d = month.find(r => r.data.barberId === b.id && r.data.date === today)?.data;
    return `<div class="row between att"><b>${esc(dn(s, b.name))}</b><span class="mut">${onLeave(s.id, b.id, today) ? t('On leave') : !d ? '' : d.status === 'absent' ? t('Absent') : `${d.in}${d.out ? ' ← ' + d.out : ''}`}</span><span class="row">${[['in', 'Arrived'], ['out', 'Left'], ['absent', 'Absent']].map(([v, l]) => `<button class="btn line sm" data-act="att" data-v="${v}" data-id="${esc(b.id)}">${t(l)}</button>`).join('')}</span></div>`; }).join('')}</div>
  <div class="card"><h3>${t('This month')}</h3>${table([t('Name'), t('Days present'), t('Days absent')], team.map(b => [esc(dn(s, b.name)), month.filter(r => r.data.barberId === b.id && r.data.status === 'in').length, month.filter(r => r.data.barberId === b.id && r.data.status === 'absent').length]))}</div>
  <div class="card"><h3>${t('Leave')}</h3><p class="mut">${t('Clients cannot book this person during leave.')}</p>
    ${table([t('Name'), t('From'), t('To'), ''], records(s, 'leave').filter(r => r.data.to >= today).map(r => [staffName(s, r.data.barberId), r.data.from, r.data.to, removeButton(r.id)]))}
    <form data-form="leave"><label>${t('Name')}<select name="barber">${barberOptions(s)}</select></label>${field('From', `name="from" type="date" min="${today}" required`)}${field('To', `name="to" type="date" min="${today}" required`)}<button class="btn">${t('Add')}</button></form></div>`;
});
ACT.att = el => {
  const s = me(), today = bizToday(s), barberId = el.dataset.id, v = el.dataset.v, clock = hhmm(now(s).min);
  const r = records(s, 'att').find(x => x.data.barberId === barberId && x.data.date === today);
  const d = v === 'absent' ? { status: 'absent', in: '', out: '' } : v === 'in' ? { status: 'in', in: r?.data.in || clock, out: '' } : { status: 'in', in: r?.data.in || clock, out: clock };
  if (r) r.data = { ...r.data, ...d }; else addRecord(s, 'att', { barberId, date: today, ...d });
  done('Saved');
};
FORM.leave = f => {
  const e = f.elements, from = e.from.value, to = e.to.value;
  if (!e.barber.value || !from || !(to >= from)) return toast(t('Check the details'));
  addRecord(me(), 'leave', { barberId: e.barber.value, from, to }); done('Saved');
};
{
  const free = barberFree;
  barberFree = (shopId, barberId, date, ...rest) => !onLeave(shopId, barberId, date) && free(shopId, barberId, date, ...rest);
}

/* ---------- أيام الأجازة بتاعة المكان ---------- */
PAGES.holidays = gated(s => `<div class="card"><h3>${t('Days off')}</h3><p class="mut">${t('Holidays and special closing days. Clients cannot book on them. The weekly day off is in Settings.')}</p>
  ${table([t('Day'), ''], records(s, 'closed').filter(r => r.data.date >= bizToday(s)).sort((a, b) => a.data.date.localeCompare(b.data.date)).map(r => [dayName(r.data.date), removeButton(r.id)]))}
  <form data-form="holiday">${field('Day', `name="date" type="date" min="${bizToday(s)}" required`)}<button class="btn">${t('Add')}</button></form></div>`);
FORM.holiday = f => {
  const s = me(), date = f.elements.date.value;
  if (!date || records(s, 'closed').some(r => r.data.date === date)) return toast(t('Check the details'));
  addRecord(s, 'closed', { date }); done('Saved');
};
{
  const open = slots;
  slots = (shop, barberId, date, ...rest) => (db.records || []).some(r => r.shopId === shop.id && r.kind === 'closed' && r.data.date === date) ? [] : open(shop, barberId, date, ...rest);
}

/* ---------- ملاحظات العملاء ---------- */
const clientNote = (s, phone) => records(s, 'client').find(r => r.data.phone === phone);
const notesCard = s => {
  if (!recordsReady) return '';
  const people = clientList(s);
  return `<div class="card"><h3>${t('Client notes')}</h3><p class="mut">${t('Only you see them: a favourite cut, an allergy, a birthday.')}</p>
    ${records(s, 'client').map(r => `<p class="row between"><span><b>${esc(r.data.name)}</b> ${esc(r.data.note)}${r.data.birthday ? ' 🎂 ' + r.data.birthday.slice(5) : ''}</span>${removeButton(r.id)}</p>`).join('')}
    ${people.length ? `<form data-form="note"><label>${t('Client')}<select name="phone">${people.map(c => opt(c.phone, `${c.name} - ${c.phone}`)).join('')}</select></label>${field('Note', 'name="note" maxlength="120"')}${field('Birthday (optional)', 'name="birthday" type="date"')}<button class="btn">${t('Save')}</button></form>` : `<p class="mut">${t('Your clients appear here after their first booking.')}</p>`}</div>`;
};
FORM.note = f => {
  const s = me(), e = f.elements, phone = e.phone.value, old = clientNote(s, phone);
  const data = { phone, name: clientList(s).find(c => c.phone === phone)?.name || '', note: e.note.value.trim() || old?.data.note || '', birthday: e.birthday.value || old?.data.birthday || '' };
  if (!data.note && !data.birthday) return toast(t('Check the details'));
  if (old) old.data = data; else addRecord(s, 'client', data);
  done('Saved');
};
const todayNotes = s => {
  const rows = db.bookings.filter(b => b.shopId === s.id && b.date === ov.date && ['booked', 'arrived'].includes(b.status)).map(b => clientNote(s, b.phone)?.data).filter(d => d?.note);
  return rows.length ? `<div class="card"><h3>${t('Remember for this day')}</h3>${rows.map(d => `<p><b>${esc(d.name)}</b> ${esc(d.note)}</p>`).join('')}</div>` : '';
};

/* ---------- التقييمات والرد ---------- */
function replyOf(r) { return (db.records || []).find(x => x.kind === 'reply' && x.data.bookingId === r.bookingId)?.data.text || ''; }
PAGES.reviews = s => {
  const list = db.reviews.filter(r => r.shopId === s.id).slice().reverse();
  return list.length ? list.map(r => `<div class="card"><p><b>${esc(dn(s, r.name))}</b> ${'★'.repeat(r.stars)}<br>${esc(dn(s, r.text))}</p>
    ${!recordsReady ? '' : `<form data-form="reply" data-id="${esc(r.bookingId)}"><label>${t('Your reply (clients see it)')}<input name="text" maxlength="200" value="${esc(replyOf(r))}"></label><button class="btn line sm">${t('Save')}</button></form>`}</div>`).join('') : `<div class="card">${t('No reviews yet.')}</div>`;
};
FORM.reply = f => {
  const s = me(), bookingId = f.dataset.id, text = f.elements.text.value.trim(), old = records(s, 'reply').find(r => r.data.bookingId === bookingId);
  if (old) { if (text) old.data = { bookingId, text }; else dropRecord(old.id); } else if (text) addRecord(s, 'reply', { bookingId, text });
  done('Saved');
};

/* ---------- العملاء جايين منين ---------- */
const SOURCES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', poster: 'Door poster', friend: 'A friend' };
const sourceLink = (s, from) => shopLink(s.id).replace(/(\?[^#]*)?#/, (m, q) => `${q ? q + '&' : '?'}from=${from}#`);
{
  const from = new URLSearchParams(location.search).get('from');
  if (from in SOURCES) sessionStorage.setItem('bookvo.from', from);
}
PAGES.sources = s => {
  const mine = db.bookings.filter(b => b.shopId === s.id && !b.busy), counts = Object.keys(SOURCES).map(k => [k, mine.filter(b => (b.note || '').includes('📣 ' + k)).length]);
  return `<div class="card"><h3>${t('Where clients come from')}</h3><p class="mut">${t('Put each link in its own place, and every booking made through it is counted.')}</p>
    ${counts.map(([k, n]) => `<div class="row between att"><b>${t(SOURCES[k])}</b><span>${t('{n} bookings', { n })}</span><button class="btn line sm" data-act="copy-link" data-v="${k}">${t('Copy link')}</button></div>`).join('')}</div>`;
};
const copyText = async text => { try { await navigator.clipboard.writeText(text); toast(t('Copied')); } catch (e) { toast(t('Could not copy, select the text instead')); } };
ACT['copy-link'] = el => copyText(sourceLink(me(), el.dataset.v));

/* ---------- اعزم صاحبك، وأعياد الميلاد ---------- */
const inviteText = (s, c) => t('Try {shop}: use code {code} for {n}% off. {link}', { shop: dn(s, s.name), code: c.code, n: c.percent, link: sourceLink(s, 'friend') });
PAGES.friends = s => {
  const today = bizToday(s), codes = (s.coupons || []).filter(c => c.active && c.code.startsWith('FRIEND') && c.until >= today);
  const soon = records(s, 'client').map(r => r.data).filter(d => d.birthday).map(d => ({ ...d, in: Array.from({ length: 15 }, (_, i) => i).find(i => addDays(today, i).slice(5) === d.birthday.slice(5)) })).filter(d => d.in !== undefined).sort((a, b) => a.in - b.in);
  return `${!couponsReady ? '' : `<div class="card"><h3>${t('Invite a friend')}</h3><p class="mut">${t('Your client sends a code to a friend, and both get the discount when they book. It lasts two months.')}</p>
    ${codes.map(c => `<p class="quote">${esc(inviteText(s, c))}</p><div class="row"><a class="btn acc sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(bookvoSign(inviteText(s, c)))}">${t('Post on WhatsApp')}</a><button class="btn line sm" data-act="copy-invite" data-id="${esc(c.id)}">${t('Copy')}</button></div>`).join('')}
    <form data-form="invite" class="row"><input name="percent" inputmode="numeric" value="10" required aria-label="${t('Discount %')}"><button class="btn line sm">${t('Create invite code')}</button></form></div>`}
  ${!recordsReady ? '' : `<div class="card"><h3>${t('Birthdays in the next two weeks')}</h3>${soon.length ? soon.map(d => `<div class="row between att"><b>🎂 ${esc(d.name)}</b><span class="mut">${dayName(addDays(today, d.in))}</span>${waButton(s, d.phone, t('Happy birthday {name}! {shop} has a treat for you this week.', { name: d.name, shop: dn(s, s.name) }), 'Send greeting')}</div>`).join('') : `<p class="mut">${t('Add birthdays in Client notes and they show up here.')}</p>`}</div>`}`;
};
ACT['copy-invite'] = el => { const s = me(), c = s.coupons.find(x => x.id === el.dataset.id); if (c) copyText(bookvoSign(inviteText(s, c))); };
FORM.invite = f => {
  const s = me(), percent = num(f.elements.percent.value);
  if (!Number.isInteger(percent) || percent < 1 || percent > 90) return toast(t('Check the details'));
  const code = 'FRIEND' + percent, until = addDays(bizToday(s), 60), old = (s.coupons ||= []).find(c => c.code === code);
  if (old) Object.assign(old, { percent, until, active: true }); else s.coupons.push({ id: uid(), code, percent, until, active: true, in_game: false, is_offer: false });
  done('Saved');
};

/* ---------- إضافة الكروت للتبويبات الموجودة ---------- */
{
  const books = PAGES.books, money = PAGES.money, clients = PAGES.clients, today = PAGES.today, barbers = PAGES.barbers;
  PAGES.books = (s, d) => goalCard(s, d) + books(s, d);
  PAGES.money = (s, d) => money(s, d) + fixedCard(s);
  PAGES.clients = (s, d) => notesCard(s) + clients(s, d);
  PAGES.today = (s, d) => todayNotes(s) + today(s, d);
  PAGES.barbers = (s, d) => {
    let star = '';
    if (modeOf(s) === 'time' && !typeOf(s).resource) {
      const best = barberStatement(s, monthStart(d), d).sort((a, b) => b.revenue - a.revenue)[0];
      if (best?.revenue > 0) star = `<div class="card"><h3>⭐ ${t('Best this month')}</h3><p><b>${esc(dn(s, best.barber.name))}</b> · ${t('{n} clients', { n: best.clients })} · ${cash(best.revenue)}</p></div>`;
    }
    return star + barbers(s, d);
  };
}
