/* حسابات الموظفين، والفروع، وملخص الأسبوع، واستبيان الرضا. النسخة الحقيقية بيبدل cloud.js أفعالها. */
const staffList = s => (db.staff ||= []).filter(x => x.shopId === s.id);
let currentStaff = () => (db?.staff || []).find(x => x.id === sessionStorage.getItem('bookvo.staffsession')) || null;
const staffOnly = s => currentStaff()?.shopId === s.id;
const newCode = () => uid().replace(/-/g, '').slice(-8).toUpperCase();
let addStaffMember = (s, data) => { (db.staff ||= []).push({ id: uid(), shopId: s.id, code: newCode(), joined: false, ...data }); save(); };
let removeStaffMember = id => { db.staff = db.staff.filter(x => x.id !== id); save(); };
let joinWithCode = async code => {
  const m = (db.staff || []).find(x => x.code === code);
  if (!m) return false;
  m.joined = true; save();
  sessionStorage.setItem('bookvo.staffsession', m.id); sessionStorage.setItem('miaadak.owner', m.shopId);
  return true;
};

/* ---------- صفحة حسابات الموظفين عند صاحب المكان ---------- */
const siteBase = () => location.href.split('#')[0];
/* الوظايف على حسب مجال المكان، وبعدها الوظايف اللي في أي مكان */
let rolesReady = true; // false في النسخة الحقيقية لحد ما update-13.sql يتشغل
const ANY_ROLES = ['Manager', 'Shift supervisor', 'Receptionist', 'Cashier', 'Accountant', 'Customer service', 'Marketing', 'Storekeeper', 'Delivery rider', 'Driver', 'Cleaner', 'Security', 'Trainee'];
const GROUP_ROLES = {
  beauty: ['Barber', 'Assistant barber', 'Hairdresser', 'Hair washer', 'Makeup artist', 'Skin care specialist', 'Nail technician', 'Massage therapist', 'Laser specialist'],
  health: ['Doctor', 'Assistant doctor', 'Nurse', 'Secretary', 'Lab technician', 'Radiology technician', 'Pharmacist', 'Physiotherapist'],
  cars: ['Mechanic', 'Car electrician', 'Car washer', 'Polishing technician', 'Tyre technician', 'Assistant technician'],
  home: ['Technician', 'Assistant technician', 'Electrician', 'Plumber', 'Carpenter', 'Painter', 'Courier'],
  fun: ['Coach', 'Referee', 'Field supervisor', 'Lifeguard', 'Activity organiser'],
  travel: ['Tour guide', 'Booking agent', 'Housekeeping', 'Bellboy', 'Maintenance technician'],
  events: ['Event planner', 'Photographer', 'Instructor', 'Sound and light technician', 'Decorator'],
  food: ['Chef', 'Assistant chef', 'Waiter', 'Host', 'Barista', 'Dishwasher'],
  services: ['Technician', 'Specialist', 'Assistant', 'Courier']
};
const rolesFor = s => [...new Set([...(GROUP_ROLES[typeOf(s).group] || GROUP_ROLES.services), ...ANY_ROLES])];
const roleSelect = s => `<label>${t('Job')}<select name="role" data-on="role">${rolesFor(s).map(r => `<option value="${r}">${t(r)}</option>`).join('')}<option value="other">${t('Another job…')}</option></select></label><label id="other-role" hidden>${t('Write the job')}<input name="custom" maxlength="30"></label>`;
document.addEventListener('change', e => { if (e.target.dataset.on === 'role') e.target.closest('form').querySelector('#other-role').hidden = e.target.value !== 'other'; });
const jobLine = (s, m) => `${m.role ? esc(t(m.role)) + ' · ' : ''}${m.barberId ? staffName(s, m.barberId) : t('All bookings')}`;
const inviteStaffText = (s, m) => t('Hi {name}, this is your staff account at {shop}. Open {link}, choose "For businesses", create your account, then write this code: {code}', { name: m.name, shop: dn(s, s.name), link: siteBase(), code: m.code });
PAGES.access = gated(s => `<div class="card"><h3>${t('Staff accounts')}</h3><p class="mut">${t('Each employee signs in with their own account: bookings and checking out only, without profits, reports or settings.')}</p>
  ${staffList(s).map(m => `<div class="row between att"><b>${esc(m.name)}</b><span class="mut">${jobLine(s, m)}</span>
    ${m.code ? `<span><bdi>${esc(m.code)}</bdi></span><a class="btn line sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(inviteStaffText(s, m))}">${t('Send on WhatsApp')}</a>` : `<span class="good">${t('Joined')}</span>`}
    <button class="btn line sm" data-act="del-staff" data-id="${esc(m.id)}">${t('Remove')}</button></div>`).join('')}
  <form data-form="staff">${field('Employee name', 'name="name" required maxlength="40"')}${rolesReady ? roleSelect(s) : ''}<label>${t('Which bookings they see')}<select name="barber"><option value="">${t('All bookings')}</option>${typeOf(s).resource ? '' : barberOptions(s)}</select></label><button class="btn acc">${t('Create staff account')}</button></form></div>`);
FORM.staff = async f => {
  const e = f.elements, name = e.name.value.trim();
  if (!name) return toast(t('Check the details'));
  const role = !e.role ? '' : e.role.value === 'other' ? e.custom.value.trim() : e.role.value;
  await addStaffMember(me(), { name, barberId: e.barber.value, ...(role ? { role } : {}) }); render(true); toast(t('Now send them the code'));
};
ACT['del-staff'] = async el => { if (confirm(t('Remove this account? They will no longer get in.'))) { await removeStaffMember(el.dataset.id); render(true); } };

/* دخول الموظف بالكود */
const joinCard = () => `<div class="card"><h2>${t('I work at a place')}</h2><form data-form="join">${field('Join code from the owner', 'name="code" dir="ltr" maxlength="12" required autocapitalize="characters"')}<button class="btn line">${t('Join')}</button></form></div>`;
{
  const base = authPage;
  authPage = () => base() + joinCard();
}
FORM.join = async f => {
  if (!(await joinWithCode(f.elements.code.value.trim().toUpperCase()))) return toast(t('This code is not valid'));
  location.hash = '#/owner/today'; render(); toast(t('Welcome to the team'));
};
{
  const login = FORM.login, logout = ACT.logout;
  FORM.login = f => { sessionStorage.removeItem('bookvo.staffsession'); return login(f); };
  ACT.logout = () => { sessionStorage.removeItem('bookvo.staffsession'); document.body.classList.remove('staff-mode'); logout(); };
}

/* ---------- شاشة الموظف: شغله النهارده، وإيه المطلوب منه ---------- */
const STAFF_TABS = ['today', 'week'];
const mineOnly = (m, b) => !m.barberId || b.barberId === m.barberId;
const earned = list => sum(list, b => Math.round(net(b) * (b.pay?.commission || 0) / 100) + (b.pay?.tip || 0));
function staffHeader(s) {
  const m = currentStaff(), today = bizToday(s), mine = db.bookings.filter(b => b.shopId === s.id && !b.busy && mineOnly(m, b));
  const list = mine.filter(b => b.date === today), done = list.filter(b => b.status === 'done');
  const month = mine.filter(b => b.status === 'done' && b.pay?.date >= monthStart(today));
  const line = (label, value) => `<div class="row between"><span>${label}</span><b>${value}</b></div>`;
  return `<div class="card summary"><h3>${t('Hello {name}', { name: esc(m.name) })}</h3><p class="mut">${m.barberId ? t('You see your own bookings') : t('All bookings')}</p>
    ${line(t('Still waiting'), list.filter(b => ['booked', 'arrived'].includes(b.status)).length)}${line(t('Finished'), done.length)}
    ${m.barberId ? line(t('Your earnings today'), money(earned(done), s)) + line(t('Your earnings this month'), money(earned(month), s)) : ''}
    <details><summary>${t('How your day works')}</summary><ol><li>${t('When the client arrives, press "Arrived".')}</li><li>${t('After the service, press "Check out" and pick the payment method.')}</li><li>${t('If the client did not come, press "No-show".')}</li><li>${t('A client from the street: press "+ Walk-in".')}</li></ol></details></div>`;
}
{
  const today = PAGES.today, week = PAGES.week, walkin = ACT.walkin;
  const own = page => (s, d) => {
    const m = staffOnly(s) && currentStaff();
    if (!m) return page(s, d);
    const all = db.bookings;
    db.bookings = all.filter(b => b.shopId !== s.id || mineOnly(m, b));
    try { return page(s, d); } finally { db.bookings = all; }
  };
  PAGES.today = own(today); PAGES.week = own(week);
  ACT.walkin = el => {
    walkin(el);
    const m = currentStaff();
    if (m?.barberId) document.querySelectorAll('#modal select[name=barber] option').forEach(o => { if (o.value !== m.barberId) o.remove(); });
  };
}

/* ---------- ملخص الأسبوع على واتساب ---------- */
function weekText(s) {
  const today = bizToday(s), from = addDays(today, -6), x = statement(s, from, today);
  const list = db.bookings.filter(b => b.shopId === s.id && !b.busy && b.date >= from && b.date <= today);
  const counts = {};
  list.filter(b => b.status === 'done').forEach(b => b.services.forEach(v => { counts[v.name] = (counts[v.name] || 0) + 1; }));
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return [t('{shop}: the week from {from} to {to}', { shop: dn(s, s.name), from, to: today }),
    `${t('Finished')}: ${list.filter(b => b.status === 'done').length}`, `${t('No-show')}: ${list.filter(b => b.status === 'noshow').length}`,
    `${t('Income')}: ${money(x.revenue, s)}`, `${t('Expenses')}: ${money(x.l.expenses, s)}`, `${t('Net profit')}: ${money(x.profit, s)}`,
    best && `${t('Most requested')}: ${dn(s, best[0])} (${best[1]})`].filter(Boolean).join('\n');
}
const weekButton = s => `<p class="row"><a class="btn acc sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(bookvoSign(weekText(s)))}">${t('Week summary on WhatsApp')}</a></p>`;
{
  const week = PAGES.week;
  PAGES.week = (s, d) => (staffOnly(s) ? '' : weekButton(s)) + week(s, d);
}

/* ---------- الفروع ---------- */
let myShops = () => { const s = me(); return s ? db.shops.filter(x => x.phone === s.phone) : []; };
let addBranch = async (s, data) => {
  const b = await makeShop({ ...data, pin: uid(), phone: s.phone, country: s.country, type: s.type, barbers: [t('Me')] });
  b.services = s.services.map(x => ({ ...x, id: uid(), addonOf: '' }));
  db.shops.push(b); save(); return b;
};
const branchSwitch = s => { const list = myShops(); return list.length < 2 ? '' : `<label class="branch">${t('Branch')}<select data-branch>${list.map(x => opt(x.id, `${dn(x, x.name)} - ${place(x.city)}`, s.id)).join('')}</select></label>`; };
document.addEventListener('change', e => { if (e.target.matches('[data-branch]')) { sessionStorage.setItem('miaadak.owner', e.target.value); render(true); } });
PAGES.branches = s => {
  const today = bizToday(s), rows = myShops().map(x => ({ x, v: statement(x, monthStart(today), today), n: db.bookings.filter(b => b.shopId === x.id && b.status === 'done' && b.date >= monthStart(today)).length }));
  const regions = COUNTRIES[s.country].regions, gov = Object.keys(regions)[0];
  return `${rows.length > 1 ? `<div class="card"><h3>${t('Branches this month')}</h3>${table([t('Branch'), t('Finished'), t('Income'), t('Expenses'), t('Net profit')], rows.sort((a, b) => b.v.profit - a.v.profit).map(({ x, v, n }) => [`${esc(dn(x, x.name))}<br><span class="mut">${place(x.city)}</span>`, n, money(v.revenue, x), money(v.l.expenses, x), money(v.profit, x)]))}${bars(rows.map(r => [esc(dn(r.x, r.x.name)), r.v.revenue]))}</div>` : `<div class="card"><p class="mut">${t('Add your second branch to compare the two here.')}</p></div>`}
  <div class="card"><h3>${t('Add a branch')}</h3><p class="mut">${t('It starts with the same services and prices, and you can change them.')}</p><form data-form="branch">${field('Shop name', `name="name" required maxlength="50" value="${esc(s.name)}"`)}
    <label>${t('Region')}<select name="gov" data-on="regGov">${options(Object.keys(regions), gov)}</select></label><label>${t('City / district')}<select name="city">${options(regions[gov])}</select></label>${field('Address', 'name="address" maxlength="100"')}<button class="btn acc">${t('Add')}</button></form></div>`;
};
FORM.branch = async f => {
  const e = f.elements, name = e.name.value.trim();
  if (!name) return toast(t('Check the details'));
  const b = await addBranch(me(), { name, gov: e.gov.value, city: e.city.value, address: e.address.value.trim() });
  if (b) { sessionStorage.setItem('miaadak.owner', b.id); render(); toast(t('Branch added')); }
};

/* ---------- استبيان الرضا بعد الزيارة ---------- */
const surveys = s => (db.surveys ||= []).filter(r => r.shopId === s.id);
let sendSurvey = async (shopId, bookingId, data) => {
  if ((db.surveys ||= []).some(r => r.bookingId === bookingId) || !db.bookings.some(b => b.id === bookingId && b.shopId === shopId && b.status === 'done')) return false;
  db.surveys.push({ bookingId, shopId, date: now(shopById(shopId)).date, ...data }); save(); return true;
};
const surveyLink = (s, b) => `${siteBase()}#/rate/${s.id}.${b.id}`;
ROUTES.rate = arg => {
  const [shopId, bookingId] = String(arg).split('.'), s = shopById(shopId);
  if (!s || !bookingId) return `<div class="card">${t('This link has expired. Ask for a new one.')}</div>`;
  return `<div class="card"><h2>${t('How was your visit to {shop}?', { shop: esc(dn(s, s.name)) })}</h2><p class="mut">${t('Only the place owner sees your answer.')}</p>
    <form data-form="survey" data-shop="${esc(shopId)}" data-id="${esc(bookingId)}"><div class="scores">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="score" value="${n}" required><span>${['😞', '🙁', '😐', '🙂', '😍'][n - 1]}</span></label>`).join('')}</div>
    <label>${t('Will you come again?')}<select name="again"><option value="1">${t('Yes')}</option><option value="">${t('No')}</option></select></label>
    ${field('What can we do better? (optional)', 'name="note" maxlength="200"')}<button class="btn acc">${t('Send')}</button></form></div>`;
};
FORM.survey = async f => {
  const e = f.elements, score = +e.score.value;
  if (!score) return;
  const ok = await sendSurvey(f.dataset.shop, f.dataset.id, { score, again: !!e.again.value, note: e.note.value.trim() });
  f.closest('.card').innerHTML = `<h2>${t(ok ? 'Thank you, your opinion reached us' : 'This survey was already answered')}</h2><a class="btn" href="#/">${t('Back to Bookvo')}</a>`;
};
PAGES.survey = gated(s => {
  const list = surveys(s).slice().reverse(), answered = new Set(list.map(r => r.bookingId)), today = bizToday(s);
  const ask = db.bookings.filter(b => b.shopId === s.id && b.status === 'done' && b.phone && b.date >= addDays(today, -7) && !answered.has(b.id)).slice(-20).reverse();
  const avg = list.length ? (sum(list, r => r.score) / list.length).toFixed(1) : '-';
  return `<div class="stats">${stat(t('Average out of 5'), avg)}${stat(t('Will come again'), list.length ? Math.round(list.filter(r => r.again).length / list.length * 100) + '%' : '-')}${stat(t('Answers'), list.length)}</div>
    <div class="card"><h3>${t('Send the survey')}</h3>${ask.length ? ask.map(b => `<div class="row between att"><b>${esc(b.name)}</b><span class="mut">${dayName(b.date)}</span>${waButton(s, b.phone, t('Hi {name}, how was your visit to {shop}? Tell us here: {link}', { name: b.name, shop: dn(s, s.name), link: surveyLink(s, b) }), 'Send on WhatsApp')}</div>`).join('') : `<p class="mut">${t('Clients you checked out this week show up here.')}</p>`}</div>
    ${list.map(r => `<div class="card"><p><b>${'★'.repeat(r.score)}</b> <span class="mut">${r.date || ''} · ${t(r.again ? 'Will come again' : 'Will not come again')}</span></p>${r.note ? `<p>${esc(r.note)}</p>` : ''}</div>`).join('')}`;
});
