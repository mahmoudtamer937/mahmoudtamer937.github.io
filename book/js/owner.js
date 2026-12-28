/* لوحة صاحب المحل */
const METHODS = { cash: 'Cash', instapay: 'InstaPay', wallet: 'Mobile wallet', card: 'Card' };
const MOVES = { expense: 'Expense', advance: '{Staff} advance', payout: '{Staff} payout' };
const TABS = { today: 'Today', close: 'Daily close', barbers: 'Accounts', money: 'Expenses', stock: 'Stock', clients: 'Clients', reports: 'Full report', settings: 'Settings' };
let ov = { date: '', from: '', to: '' };
const me = () => shopById(sessionStorage.getItem('miaadak.owner'));
const cash = n => money(n, me());
const stat = (label, value, cls = '') => `<div class="stat"><b class="${cls}">${value}</b><span>${label}</span></div>`;
const table = (head, rows) => rows.length ? `<div class="scroll"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>` : `<p class="mut">${t('No data yet.')}</p>`;
const methodOptions = sel => countryOf(me()).methods.map(k => opt(k, t(METHODS[k] || k), sel)).join('');
const barberOptions = (s, sel) => s.barbers.filter(b => b.active).map(b => opt(b.id, dn(s, b.name), sel)).join('');
const num = v => { const n = Number(digits(v)); return Number.isFinite(n) && n >= 0 ? n : NaN; };
const field = (label, attrs) => `<label>${t(label)}<input ${attrs}></label>`;

function authPage() {
  const countries = Object.keys(COUNTRIES), regions = COUNTRIES[DEFAULT_COUNTRY].regions, gov = Object.keys(regions)[0];
  return `<div class="card"><h2>${t('Owner sign in')}</h2><form data-form="login">
   <label>${t('Shop')}<select name="shop">${db.shops.map(s => opt(s.id, `${dn(s, s.name)} - ${place(s.city)}`)).join('')}</select></label>
   ${field('PIN', 'name="pin" type="password" inputmode="numeric" required')}
   <button class="btn">${t('Sign in')}</button> <span class="mut">${t('Demo shops: 1234')}</span></form></div>
  <div class="card"><h2>${t('Register your shop for free')}</h2><form data-form="register">
   ${field('Shop name', 'name="name" required maxlength="50"')}
   ${countries.length > 1 ? `<label>${t('Country')}<select name="country" data-on="regCountry">${countries.map(c => opt(c, place(COUNTRIES[c].name), DEFAULT_COUNTRY)).join('')}</select></label>` : ''}
   ${liveTypes().length > 1 ? `<label>${t('Business type')}<select name="type">${liveTypes().map(k => opt(k, `${TYPES[k].icon} ${t(TYPES[k].label)}`)).join('')}</select></label>` : ''}
   <label>${t('Region')}<select name="gov" data-on="regGov">${options(Object.keys(regions), gov)}</select></label>
   <label>${t('City / district')}<select name="city">${options(regions[gov])}</select></label>
   ${field('Address', 'name="address" maxlength="100"')}
   ${field('Shop mobile', 'name="phone" inputmode="tel" dir="ltr" required')}
   ${field('Dashboard PIN (4 digits or more)', 'name="pin" type="password" inputmode="numeric" minlength="4" required')}
   <input type="hidden" name="lat"><input type="hidden" name="lng"><p><button type="button" class="btn line sm" data-act="set-location">${icon('nav')} ${t('Set my place on the map (optional)')}</button></p>
   <button class="btn acc">${t('Create shop')}</button></form></div>`;
}
FORM.login = async f => {
  const s = shopById(f.elements.shop.value);
  if (!s || await hashPin(digits(f.elements.pin.value), s.id) !== s.pin) return toast(t('Wrong PIN'));
  sessionStorage.setItem('miaadak.owner', s.id); ov = { date: '', from: '', to: '' }; render();
};
FORM.register = async f => {
  const el = f.elements, country = el.country?.value || DEFAULT_COUNTRY;
  const name = el.name.value.trim(), phone = normPhone(el.phone.value, country), pin = digits(el.pin.value);
  if (!name || !COUNTRIES[country].phone.test(phone)) return toast(t('Enter a shop name and a valid mobile number'));
  if (!/^\d{4,}$/.test(pin)) return toast(t('PIN must be at least 4 digits'));
  const type = el.type?.value || liveTypes()[0];
  const s = await makeShop({ name, phone, pin, country, type, gov: el.gov.value, city: el.city.value, address: el.address.value.trim(), barbers: [t('Me')] });
  if (el.lat.value) Object.assign(s, { lat: +el.lat.value, lng: +el.lng.value });
  db.shops.push(s); save();
  sessionStorage.setItem('miaadak.owner', s.id); ov = { date: '', from: '', to: '' };
  history.replaceState(null, '', '#/owner/settings'); render(); scrollTo(0, 0); toast(t('Shop created. Check your prices and team'));
};
ACT.logout = () => { sessionStorage.removeItem('miaadak.owner'); render(); };
function ownerChange(k, v) { if (k in ov) { ov[k] = v; render(true); } }

function ownerPage(tab) {
  const s = me(); if (!s) return authPage();
  if (!Object.hasOwn(TABS, tab)) tab = 'today';
  const today = bizToday(s);
  ov.date ||= today; ov.to ||= today; ov.from ||= today.slice(0, 8) + '01';
  return `<div class="row between"><h1>${esc(dn(s, s.name))}</h1><button class="btn line sm" data-act="logout">${t('Sign out')}</button></div>
   <nav class="tabs">${Object.entries(TABS).map(([k, v]) => `<a href="#/owner/${k}" class="${k === tab ? 'on' : ''}">${k === 'barbers' ? t(typeOf(s).accounts) : t(v)}</a>`).join('')}</nav>` + PAGES[tab](s, today);
}
const datePick = (k, label) => field(label, `type="date" data-on="${k}" value="${ov[k]}"`);
const range = () => `<div class="filters">${datePick('from', 'From')}${datePick('to', 'To')}</div>`;
const signed = v => `<bdi class="${v < 0 ? 'bad-t' : 'good'}">${cash(v)}</bdi>`;

const PAGES = {
  today(s) {
    const list = db.bookings.filter(b => b.shopId === s.id && b.date === ov.date).sort((a, b) => a.start - b.start);
    const l = ledger(s.id, ov.date, ov.date);
    return `<div class="row between">${datePick('date', 'Day')}${modeOf(s) === 'time' ? `<button class="btn acc" data-act="walkin">${t('+ Walk-in')}</button>` : `<a class="btn acc" href="#/shop/${esc(s.id)}">${t('+ New booking')}</a>`}</div>
    ${remindersCard(s)}
    <div class="stats">${stat(t('Bookings'), list.filter(b => ACTIVE.includes(b.status)).length)}${stat(t('Finished'), l.paid.length)}${stat(t(ov.date === bizToday(s) ? "Today's income" : "Day's income"), cash(l.services + l.products + l.tips))}${stat(t('No-show'), list.filter(b => b.status === 'noshow').length)}</div>
    ${list.length ? list.map(b => {
      const open = ['booked', 'arrived'].includes(b.status);
      const missed = db.bookings.filter(x => x.shopId === s.id && x.phone && x.phone === b.phone && x.status === 'noshow').length;
      const reminder = reminderText(s, b);
      return `<div class="card"><div class="row between"><b>${time12(b.start)} · ${esc(b.name)}</b>${tag(b.status)}</div>
      ${b.address || b.note ? `<p class="mut">${b.address ? '📍 ' + esc(b.address) : ''} ${b.note ? '📝 ' + esc(b.note) : ''}</p>` : ''}
      ${b.address ? `<p class="row"><a class="btn line sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.address)}">${icon('nav')} ${t('Directions')}</a></p>` : ''}
      ${b.prepay ? `<p class="bad-t">${t('Client says they sent {amount} by {method}, reference {ref}. Check your app before confirming.', { amount: cash(b.prepay.amount), method: t(METHODS[b.prepay.method]), ref: esc(b.prepay.ref) })}</p>` : ''}
      <div class="mut">${b.barberId ? esc(barberName(s, b.barberId)) + ' · ' : ''}${serviceNames(s, b)} · ${cash(b.pay ? net(b) : b.total)}${b.coupon ? ` · ${t('Code')} <bdi>${esc(b.coupon)}</bdi> (${b.couponPercent}%)` : ''}${b.depositOk && !b.pay ? ' · ' + t('Deposit {paid} paid, {rest} left', { paid: cash(b.deposit), rest: cash(Math.max(0, b.total - b.deposit)) }) : ''}${b.pay ? ' · ' + t(METHODS[b.pay.method] || '') : ''}${missed ? ` · <span class="bad-t">${t('Missed {n} times before', { n: missed })}</span>` : ''}</div>
      ${open && b.deposit && !b.depositOk ? `<p><button class="btn acc sm" data-act="deposit-ok" data-id="${esc(b.id)}">${t('Deposit received')}</button></p>` : ''}
      ${open ? `<div class="row">${b.status === 'booked' ? `<button class="btn line sm" data-act="status" data-v="arrived" data-id="${esc(b.id)}">${t('Arrived')}</button>` : ''}
       <button class="btn sm" data-act="pay" data-id="${esc(b.id)}">${t('Check out')}</button>
       <button class="btn line sm" data-act="status" data-v="noshow" data-id="${esc(b.id)}">${t('No-show')}</button>
       <button class="btn line sm" data-act="status" data-v="cancelled" data-id="${esc(b.id)}">${t('Cancel')}</button>
       ${b.phone ? `<a class="btn line sm" target="_blank" rel="noopener" href="${waLink(s, b.phone)}?text=${encodeURIComponent(reminder)}">${t('WhatsApp reminder')}</a>` : ''}</div>` : ''}</div>`;
    }).join('') : `<div class="card">${t('No bookings on this day.')}</div>`}`;
  },
  close(s) {
    const d = ov.date, l = ledger(s.id, d, d), c = db.closes[closeKey(s.id, d)], locked = c?.locked;
    const prev = Object.entries(db.closes).filter(([k, v]) => k.startsWith(s.id + '|') && k < closeKey(s.id, d) && v.locked).sort().pop();
    const opening = c?.opening ?? prev?.[1].counted ?? 0;
    const expected = opening + l.cashIn - l.cashOut;
    const pending = db.bookings.filter(b => b.shopId === s.id && b.date === d && ['booked', 'arrived'].includes(b.status)).length;
    const history = Object.entries(db.closes).filter(([k]) => k.startsWith(s.id + '|')).sort().reverse().slice(0, 30);
    return `${datePick('date', 'Day to close')}
    <div class="stats">${stat(t('Services'), cash(l.services))}${stat(t('Products'), cash(l.products))}${stat(t('Tips'), cash(l.tips))}${stat(t('Discounts'), cash(l.discounts))}</div>
    <div class="card"><h3>${t('Takings by payment method')}</h3>${table([t('Method'), t('Amount')], Object.entries(l.methods).map(([k, v]) => [t(METHODS[k] || k), cash(v)]))}</div>
    <div class="card"><h3>${t('Cash drawer')}</h3>${table([t('Item'), t('Amount')], [[t('Opening float'), cash(opening)], [t('+ Cash in'), cash(l.cashIn)], [t('− Expenses'), cash(l.expenses)], [t('− Advances'), cash(l.advances)], [t('− Payouts'), cash(l.payouts)], [`<b>${t('Expected in drawer')}</b>`, `<b>${cash(expected)}</b>`]])}
    ${locked ? `<p>${t('✓ Day closed. Counted:')} <b>${cash(c.counted)}</b> · ${t('Difference:')} <b>${signed(c.diff)}</b> ${esc(c.note)}</p>
      <a class="btn acc sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(bookvoSign([dn(s, s.name) + ' · ' + d, t('Revenue') + ': ' + cash(l.services + l.products), t('Tips') + ': ' + cash(l.tips), t('Expenses') + ': ' + cash(l.expenses), t('Counted') + ': ' + cash(c.counted), t('Difference') + ': ' + cash(c.diff)].join('\n')))}">${t('Send day summary on WhatsApp')}</a>
      <button class="btn line sm" data-act="reopen">${t('Reopen day')}</button> <button class="btn sm" data-act="print">${t('Print')}</button>` :
      `${pending ? `<p class="bad-t">${t('Bookings still without payment or status: {n}', { n: pending })}</p>` : ''}${c?.reopened ? `<p class="mut">${t('Times this day was reopened: {n}', { n: c.reopened })}</p>` : ''}
      <form data-form="close">${field('Opening float (change)', `name="opening" inputmode="decimal" value="${opening}" required`)}
      ${field('Cash you actually counted', 'name="counted" inputmode="decimal" required')}
      ${field('Note', 'name="note" maxlength="100"')}<button class="btn">${t('Close the day')}</button></form>`}</div>
    <div class="card"><h3>${t('Closing history')}</h3>${table([t('Day'), t('Counted'), t('Short / over')], history.filter(([, v]) => v.locked).map(([k, v]) => [k.split('|')[1], cash(v.counted), signed(v.diff)]))}</div>`;
  },
  barbers(s) {
    if (modeOf(s) !== 'time') {
      const l = ledger(s.id, ov.from, ov.to);
      return `${range()}<div class="card">${table([t('Service'), t('Bookings served'), t('Revenue')], s.services.map(x => { const mine = l.paid.filter(b => b.services[0].id === x.id); return [esc(dn(s, x.name)), mine.length, cash(sum(mine, net))]; }))}</div>`;
    }
    const rows = barberStatement(s, ov.from, ov.to);
    if (typeOf(s).resource) return `${range()}<div class="card">${table([t(typeOf(s).staffTitle), t('Bookings served'), t('Revenue')], rows.map(r => [esc(dn(s, r.barber.name)), r.clients, cash(r.revenue)]))}
      <p class="mut">${ts(s, 'Accounts per {staff}: bookings and revenue for the selected period.')}</p><button class="btn sm" data-act="print">${t('Print')}</button></div>`;
    return `${range()}<div class="card">${table([typeOf(s).staffTitle, 'Clients served', 'Revenue', 'Rate %', 'Commission', 'Tips', 'Advances', 'Paid out', 'Still owed'].map(k => t(k)),
      rows.map(r => [esc(dn(s, r.barber.name)), r.clients, cash(r.revenue), r.barber.commission + '%', cash(r.commission), cash(r.tips), cash(r.advances), cash(r.payouts), `<b><bdi class="${r.due < 0 ? 'bad-t' : ''}">${cash(r.due)}</bdi></b>`]))}
      <p class="mut">${ts(s, 'Still owed = commission + tips − advances − payouts, for the selected period. A negative number means the {staff} has taken more than earned.')}</p>
      <div class="row"><button class="btn sm" data-act="print">${t('Print')}</button><button class="btn line sm" data-act="csv">${t('Export to Excel (CSV)')}</button></div></div>`;
  },
  money(s, today) {
    const l = ledger(s.id, ov.from, ov.to);
    return `<div class="card"><h3>${t('Record a drawer movement ({day})', { day: today })}</h3><form data-form="move">
      <label>${t('Type')}<select name="type">${Object.entries(MOVES).filter(([k]) => k === 'expense' || !typeOf(s).resource).map(([k, v]) => opt(k, ts(s, v))).join('')}</select></label>
      ${typeOf(s).resource ? '' : `<label>${ts(s, '{Staff} (for advances and payouts)')}<select name="barber">${barberOptions(s)}</select></label>`}
      ${field('Amount', 'name="amount" inputmode="decimal" required')}${field('Details', `name="note" maxlength="80" placeholder="${t('Electricity, blades...')}"`)}
      <button class="btn">${t('Record')}</button></form></div>${range()}
      <div class="card">${table(['Day', 'Type', 'Details', 'Amount'].map(k => t(k)), l.moves.slice().reverse().map(m => [m.date, ts(s, MOVES[m.type]), esc([m.type === 'expense' ? '' : barberName(s, m.barberId), m.note].filter(Boolean).join(' · ')), cash(m.amount)]))}</div>`;
  },
  stock(s) {
    const list = db.products.filter(p => p.shopId === s.id);
    return `<div class="card">${table([t('Product'), t('Price'), t('Cost'), t('In stock'), ''], list.map(p => [esc(dn(s, p.name)), cash(p.price), cash(p.cost), p.qty < 3 ? `<b class="bad-t">${p.qty} ⚠</b>` : p.qty,
      `<button class="btn sm" data-act="sell" data-id="${esc(p.id)}">${t('Sell')}</button> <button class="btn line sm" data-act="count" data-id="${esc(p.id)}">${t('Count')}</button>`]))}</div>
    <div class="card"><h3>${t('New product / restock')}</h3><form data-form="product">${field('Name (an existing one adds to stock)', 'name="name" required maxlength="40"')}
      ${field('Selling price', 'name="price" inputmode="decimal" required')}${field('Purchase price', 'name="cost" inputmode="decimal" required')}${field('Quantity', 'name="qty" inputmode="numeric" required')}<button class="btn">${t('Save')}</button></form></div>
    <div class="card"><h3>${t('Stock count results')}</h3>${table(['Day', 'Product', 'In system', 'Actual', 'Difference'].map(k => t(k)), (s.counts || []).slice(-20).reverse().map(c => [c.date, esc(dn(s, c.name)), c.system, c.counted, `<bdi class="${c.counted < c.system ? 'bad-t' : 'good'}">${c.counted - c.system}</bdi>`]))}</div>`;
  },
  clients(s) {
    const map = {};
    db.bookings.filter(b => b.shopId === s.id && b.phone).forEach(b => {
      const c = map[b.phone] ||= { name: b.name, phone: b.phone, visits: 0, spent: 0, missed: 0, last: '' };
      c.name = b.name;
      if (b.status === 'done') { c.visits++; c.spent += net(b); if (b.date > c.last) c.last = b.date; }
      if (b.status === 'noshow') c.missed++;
    });
    const today = bizToday(s);
    const away = Object.values(map).filter(c => c.last && dayIndex(today) - dayIndex(c.last) >= cycleOf(s) && !db.bookings.some(b => b.shopId === s.id && b.phone === c.phone && b.status === 'booked' && b.date >= today));
    const invite = c => t('Hi {name}, we miss you at {shop}. Book your next visit: {link}', { name: c.name, shop: dn(s, s.name), link: shopLink(s.id) });
    return `<div class="card"><h3>${t('Time to invite back ({n} days since last visit)', { n: cycleOf(s) })}</h3>${table([t('Client'), t('Last visit'), ''], away.map(c => [esc(c.name), c.last, `<a class="btn sm" target="_blank" rel="noopener" href="${waLink(s, c.phone)}?text=${encodeURIComponent(invite(c))}">${t('Invite on WhatsApp')}</a>`]))}</div>
    <div class="card"><h3>${t('Loyalty card')}</h3><form data-form="loyalty">${field('Free visit after how many visits? (0 = off)', `name="n" inputmode="numeric" value="${s.loyalty}"`)}<button class="btn">${t('Save')}</button></form></div>
    <div class="card">${table(['Client', 'Mobile', 'Visits', 'Spent', 'Missed', 'Last visit'].map(k => t(k)), Object.values(map).sort((a, b) => b.spent - a.spent).map(c => [esc(c.name), `<span dir="ltr">${esc(c.phone)}</span>`, s.loyalty && c.visits && c.visits % (s.loyalty + 1) === s.loyalty ? `${c.visits} 🎁` : c.visits, cash(c.spent), c.missed, c.last || '-']))}</div>`;
  },
  reports(s) {
    const l = ledger(s.id, ov.from, ov.to);
    const commission = sum(barberStatement(s, ov.from, ov.to), r => r.commission);
    const profit = l.services + l.products - l.productCost - l.expenses - commission;
    const days = {}, svc = {};
    l.paid.forEach(b => { days[b.pay.date] = (days[b.pay.date] || 0) + net(b); b.services.forEach(x => svc[x.name] = (svc[x.name] || 0) + 1); });
    l.sales.forEach(x => days[x.date] = (days[x.date] || 0) + x.amount);
    const max = Math.max(1, ...Object.values(days));
    return `${range()}<div class="stats">${stat(t('Revenue'), cash(l.services + l.products))}${stat(t('Commissions'), cash(commission))}${stat(t('Expenses'), cash(l.expenses))}${stat(t('Shop net profit'), `<bdi>${cash(profit)}</bdi>`, profit < 0 ? 'bad-t' : 'good')}${stat(t('Average bill'), cash(l.paid.length ? l.services / l.paid.length : 0))}</div>
    <div class="card"><h3>${t('Daily revenue')}</h3>${table([t('Day'), t('Amount'), ''], Object.keys(days).sort().map(d => [d, cash(days[d]), `<div class="bar" style="width:${Math.round(days[d] / max * 180)}px"></div>`]))}</div>
    <div class="card"><h3>${t('Most requested services')}</h3>${table([t('Service'), t('Times')], Object.entries(svc).sort((a, b) => b[1] - a[1]).map(([k, v]) => [esc(dn(s, k)), v]))}</div>`;
  },
  settings(s) {
    const transfers = countryOf(s).methods.filter(m => m === 'instapay' || m === 'wallet');
    const payCard = transfers.length ? `<div class="card"><h3>${t('Receive transfers when clients book')}</h3><p class="mut">${t('Leave empty to take payment at the shop only. Transfers are not checked automatically.')}</p><form data-form="payto">${transfers.map(m => field(METHODS[m], `name="${m}" dir="ltr" maxlength="60" value="${esc(s.pay[m])}"`)).join('')}${field('Deposit to confirm a booking (0 = none)', `name="deposit" inputmode="decimal" value="${s.deposit || 0}"`)}<p class="mut">${t('Clients who missed two appointments are always asked for a deposit.')}</p><button class="btn">${t('Save')}</button></form></div>` : '';
    const days = Array.from({ length: 7 }, (_, i) => dateFmt(addDays('2026-01-04', i), { weekday: 'long' })); // 2026-01-04 يوم أحد
    return `<div class="card"><h3>${t('Your booking link')}</h3><p class="mut">${t('Put it in your Instagram and Facebook bio and your WhatsApp status.')}</p><button class="btn" data-act="share" data-id="${esc(s.id)}">${t('Copy / share link')}</button></div>
    ${payCard}
    <div class="card"><h3>${t('Opening hours')}</h3><form data-form="hours"><div class="filters">${field('Opens', `type="time" name="open" value="${esc(s.open)}" required`)}${field('Closes', `type="time" name="close" value="${esc(s.close)}" required`)}</div>
      <p>${t('Days off')}</p><div class="row">${days.map((d, i) => `<label><input type="checkbox" name="off" value="${i}" style="width:auto" ${s.offDays.includes(i) ? 'checked' : ''}> ${d}</label>`).join('')}</div><button class="btn">${t('Save')}</button></form></div>
    ${modeOf(s) === 'time' ? '' : otherSettings(s)}<div class="card" ${modeOf(s) === 'time' ? '' : 'hidden'}><h3>${t('Services and prices')}</h3>${table([t('Service'), t('Minutes'), t('Price'), ''], mainServices(s).flatMap(x => [x, ...addonsOf(s, x)]).map(x => [(isAddon(s, x) ? '↳ ' : '') + esc(dn(s, x.name)), x.dur, cash(x.price), `<button class="btn line sm" data-act="del-svc" data-id="${esc(x.id)}">${t('Delete')}</button>`]))}
      ${moreServices(s)}<form data-form="service">${addonPicker(s)}<div class="filters"><input name="name" placeholder="${t('Service name (an existing one is updated)')}" required maxlength="40"><input name="dur" inputmode="numeric" placeholder="${t('Duration in minutes (optional)')}"><input name="price" inputmode="decimal" placeholder="${t('Price')}" required></div><p><button class="btn">${t('Save service')}</button></p></form></div>
    <div class="card" ${modeOf(s) === 'time' ? '' : 'hidden'}><h3>${t(typeOf(s).staffMany)}</h3>${table([t('Name'), t('Rate %'), t('Status'), ''], s.barbers.map(b => [esc(dn(s, b.name)), b.commission + '%', t(b.active ? 'Active' : 'Paused'), `<button class="btn line sm" data-act="toggle-barber" data-id="${esc(b.id)}">${t(b.active ? 'Pause' : 'Activate')}</button>`]))}
      <form data-form="barber"><div class="filters"><input name="name" placeholder="${ts(s, '{Staff} name (an existing one gets the new rate)')}" required maxlength="30"><input name="commission" inputmode="numeric" placeholder="${t('Commission %')}" required></div><p><button class="btn">${t('Save')}</button></p></form></div>
    <div class="card"><h3>${t('Backup')}</h3><p class="mut">${t("Includes all site data on this device. Keep it somewhere safe, it contains clients' numbers.")}</p><div class="row"><button class="btn sm" data-act="backup">${t('Download backup')}</button><label>${t('Restore')}<input type="file" accept=".json" data-on="restore"></label></div></div>`;
  }
};

let addonsReady = true; // false لو القاعدة لسه من غير update-8.sql
/* "أضف خدمة تانية": المنتشر بضغطة، أو اكتب اسمها وسعرها */
function moreServices(s) {
  const have = new Set(s.services.map(x => dn(s, x.name))), list = (MORE[s.type] || []).filter(([n]) => !have.has(t(n)));
  return `<h4>+ ${t('Add another service')}</h4><p class="mut">${t('Tap a ready one, or type its name and price yourself.')}</p>${list.length ? `<div class="ideas">${list.map(([n, d, p]) => `<button type="button" data-act="idea-main" data-v="${esc(t(n))}" data-d="${d}" data-p="${p}">+ ${esc(t(n))}</button>`).join('')}</div>` : ''}`;
}
ACT['idea-main'] = el => {
  const f = el.closest('.card').querySelector('[data-form=service]'), e = f.elements;
  e.name.value = el.dataset.v; e.dur.value = el.dataset.d; e.price.value = el.dataset.p;
  if (e.addon) e.addon.value = '';
  e.price.scrollIntoView({ block: 'center' }); e.price.focus();
};
function addonPicker(s) {
  if (!addonsReady || !mainServices(s).length) return '';
  const have = new Set(s.services.map(x => dn(s, x.name))), ideas = (EXTRAS[s.type] || []).filter(([n]) => !have.has(t(n)));
  return `<label>${t('Extra on a service?')}<select name="addon">${opt('', t('No, a main service'))}${mainServices(s).map(x => opt(x.id, t('Extra on: {name}', { name: esc(dn(s, x.name)) }))).join('')}</select></label>
    ${modeOf(s) === 'time' ? '' : `<p class="mut">${t(modeOf(s) === 'seats' ? 'The extra price is per person.' : 'The extra price is per day.')}</p>`}${ideas.length ? `<p class="mut">${t('Popular extras, tap one and set your price')}</p><div class="ideas">${ideas.map(([n, d, p]) => `<button type="button" data-act="idea" data-v="${esc(t(n))}" data-d="${d}" data-p="${p}">+ ${esc(t(n))}</button>`).join('')}</div>` : ''}`;
}
ACT.idea = el => {
  const f = el.closest('form'), e = f.elements;
  e.name.value = el.dataset.v; e.price.value = el.dataset.p;
  if (e.dur) e.dur.value = el.dataset.d;
  if (!e.addon.value) e.addon.value = mainServices(me())[0].id;
  e.price.focus();
};

/* خدمات الإيجار بالأيام والمقاعد */
function otherSettings(s) {
  const seats = modeOf(s) === 'seats';
  const trips = seats ? `<div class="card"><h3>${t('Upcoming dates')}</h3>${table([t('Service'), t('Day'), t('Seats')], s.trips.filter(x => x.date >= bizToday(s)).sort((a, b) => a.date.localeCompare(b.date)).map(x => [esc(dn(s, s.services.find(v => v.id === x.serviceId)?.name || '')), `${x.date} ${esc(x.time)}`, `${x.seats - seatsLeft(s, x)} / ${x.seats}`]))}
    <form data-form="trip"><label>${t('Service')}<select name="sv">${mainServices(s).map(x => opt(x.id, dn(s, x.name))).join('')}</select></label>${field('Day', `type="date" name="date" min="${bizToday(s)}" required`)}${field('Time', 'type="time" name="time" value="09:00" required')}<button class="btn">${t('Add date')}</button></form></div>` : '';
  return `<div class="card"><h3>${t('Services and prices')}</h3>${table([t('Service'), t('Price'), t(seats ? 'Seats' : 'Units')], mainServices(s).flatMap(x => [x, ...addonsOf(s, x)]).map(x => [(isAddon(s, x) ? '↳ ' : '') + esc(dn(s, x.name)), cash(x.price), isAddon(s, x) ? '' : x.qty]))}
    <form data-form="unit">${addonPicker(s)}${field('Service name (an existing one is updated)', 'name="name" required maxlength="40"')}${field('Price', 'name="price" inputmode="decimal" required')}${field(seats ? 'Seats' : 'Units', 'name="qty" inputmode="numeric"')}<button class="btn">${t('Save service')}</button></form></div>${trips}`;
}
FORM.unit = f => {
  const s = me(), name = f.elements.name.value.trim(), price = num(f.elements.price.value), qty = num(f.elements.qty.value);
  const addonOf = f.elements.addon?.value || '', units = addonOf ? 1 : qty;
  if (!name || Number.isNaN(price) || !Number.isInteger(units) || units < 1) return toast(t('Check the details'));
  const x = s.services.find(v => (v.name === name || dn(s, v.name) === name) && (!addonsReady || (v.addonOf || '') === addonOf));
  if (x) Object.assign(x, { price, qty: units }); else s.services.push({ id: uid(), name, price, qty: units, dur: 0, addonOf });
  done('Saved');
};
FORM.trip = f => {
  const s = me(), x = s.services.find(v => v.id === f.elements.sv.value), date = f.elements.date.value, time = f.elements.time.value;
  if (!x || !time || !(date >= bizToday(s))) return toast(t('Check the details'));
  s.trips.push({ id: uid(), serviceId: x.id, date, time, seats: x.qty, price: x.price });
  done('Saved');
};

/* ---------- أفعال اللوحة ---------- */
const mineBooking = id => db.bookings.find(b => b.id === id && b.shopId === me()?.id);
const locked = (s, d) => { if (isClosed(s.id, d)) { toast(t('This day is closed, reopen it from Daily close first')); return true; } return false; };
const done = msg => { save(); closeModal(); render(true); if (msg) toast(t(msg)); };

ACT['deposit-ok'] = el => { const b = mineBooking(el.dataset.id); if (b) { b.depositOk = true; done('Saved'); } };
ACT.status = el => {
  const b = mineBooking(el.dataset.id);
  if (!b || (el.dataset.v === 'cancelled' && !confirm(t('Cancel this booking?')))) return;
  b.status = el.dataset.v; done();
};
ACT.pay = el => {
  const b = mineBooking(el.dataset.id);
  const visits = db.bookings.filter(x => x.shopId === b.shopId && x.phone && x.phone === b.phone && x.status === 'done').length + 1;
  const gift = me().loyalty && b.phone && visits % (me().loyalty + 1) === 0 ? `<p class="good"><b>🎁 ${t('Loyalty reward: this visit is free')}</b></p>` : '';
  modal(`<h3>${t('Bill for {name}: {total}', { name: esc(b.name), total: cash(b.total) })}</h3>${gift}<form data-form="pay" data-id="${esc(b.id)}"><label>${t('Payment method')}<select name="method">${methodOptions(b.prepay?.method)}</select></label>
   <div class="extras"></div><p><button type="button" class="btn line sm" data-act="add-extra">${t('+ Add an item not on the list')}</button></p>
   <label class="chipbox"><input type="checkbox" name="keep"> ${t('Save new items to my price list')}</label>
   ${field('Final amount', `name="final" inputmode="decimal" value="${b.total}" data-base="${b.total}"`)}${field('Discount', 'name="discount" inputmode="decimal" value="0"')}${field('Tip', 'name="tip" inputmode="decimal" value="0"')}<button class="btn acc">${t('Paid')}</button></form>`);
  const form = document.querySelector('[data-form=pay]');
  for (const name of askedOf(b.note)) {
    ACT['add-extra'](form.querySelector('[data-act=add-extra]'));
    const row = form.querySelector('.extras').lastElementChild;
    row.dataset.asked = '1'; row.querySelector('[name=xname]').value = name;
  }
};
FORM.pay = f => {
  const s = me(), b = mineBooking(f.dataset.id), today = bizToday(s);
  const discount = num(f.elements.discount.value), tip = num(f.elements.tip.value);
  const final = num(f.elements.final.value);
  if (!(discount <= final) || Number.isNaN(tip)) return toast(t('Check the numbers'));
  if (!['booked', 'arrived'].includes(b.status) || locked(s, today)) return;
  const extras = extraRows(f);
  if (extras.some(x => !x.name || !(x.price > 0))) return toast(t('Check the numbers'));
  if (extras.length) b.services = [...b.services, ...extras.map(x => ({ name: x.name, price: x.price, dur: 0, extra: true }))];
  if (f.elements.keep.checked) extras.forEach(x => { if (!s.services.some(v => v.name === x.name)) s.services.push({ id: uid(), name: x.name, dur: 30, price: x.price }); });
  b.status = 'done'; b.total = final;
  b.pay = { method: f.elements.method.value, discount, tip, date: today, commission: s.barbers.find(x => x.id === b.barberId)?.commission || 0 };
  done('Payment recorded');
};
/* بنود مش في القايمة: بتتجمع على المبلغ النهائي */
const extraRows = f => [...f.querySelectorAll('.extra')].map(r => ({ name: r.querySelector('[name=xname]').value.trim(), price: num(r.querySelector('[name=xprice]').value || 'x'), skip: r.dataset.asked && !r.querySelector('[name=xprice]').value })).filter(x => !x.skip && (x.name || x.price));
ACT['add-extra'] = el => { el.closest('form').querySelector('.extras').insertAdjacentHTML('beforeend', `<div class="filters extra"><input name="xname" maxlength="40" placeholder="${t('Item')}" aria-label="${t('Item')}"><input name="xprice" inputmode="decimal" placeholder="${t('Price')}" aria-label="${t('Price')}"></div>`); };
document.addEventListener('input', e => {
  const f = e.target.closest('[data-form=pay]'); if (!f || !e.target.matches('[name=xprice]')) return;
  f.elements.final.value = +f.elements.final.dataset.base + sum(extraRows(f), x => x.price || 0);
});
ACT.walkin = () => {
  const s = me();
  modal(`<h3>${t('Walk-in client')}</h3><form data-form="walkin">${field('Name', `name="name" placeholder="${t('Optional')}" maxlength="40"`)}${field('Mobile', `name="phone" inputmode="tel" placeholder="${t('Optional')}" dir="ltr"`)}
   <label>${ts(s, '{Staff}')}<select name="barber">${barberOptions(s)}</select></label>${s.services.map(x => `<label class="check"><span><input type="checkbox" name="svc" value="${esc(x.id)}">${esc(dn(s, x.name))}</span><b>${cash(x.price)}</b></label>`).join('')}<div class="extras"></div><p><button type="button" class="btn line sm" data-act="add-extra">${t('+ Add an item not on the list')}</button></p><button class="btn acc">${t('Add now')}</button></form>`);
};
FORM.walkin = f => {
  const s = me(), ids = [...f.querySelectorAll('[name=svc]:checked')].map(x => x.value), sv = s.services.filter(x => ids.includes(x.id));
  const barber = f.elements.barber.value;
  const more = extraRows(f);
  if (more.some(x => !x.name || !(x.price > 0))) return toast(t('Check the numbers'));
  if (!(sv.length + more.length) || !barber) return toast(ts(s, 'Pick a service and a {staff}'));
  const phone = normPhone(f.elements.phone.value, s.country);
  if (phone && !countryOf(s).phone.test(phone)) return toast(t('That mobile number is not valid'));
  const date = bizToday(s), n = now(s), start = n.min + (n.date > date ? 1440 : 0), dur = sum(sv, x => x.dur) || 30;
  if (!barberFree(s.id, barber, date, start, dur) && !confirm(ts(s, 'This {staff} has a booking at this time. Add anyway?'))) return;
  db.bookings.push({ id: uid(), code: uid().slice(-5).toUpperCase(), shopId: s.id, barberId: barber, date, start, dur, services: [...sv.map(x => ({ ...x })), ...more.map(x => ({ name: x.name, price: x.price, dur: 0, extra: true }))], total: sum(sv, x => x.price) + sum(more, x => x.price), name: f.elements.name.value.trim() || t('Guest'), phone, status: 'arrived', source: 'walkin' });
  ov.date = date; done('Added');
};
FORM.close = f => {
  const s = me(), d = ov.date, l = ledger(s.id, d, d), opening = num(f.elements.opening.value), counted = num(f.elements.counted.value);
  if (Number.isNaN(opening) || Number.isNaN(counted)) return toast(t('Check the numbers'));
  if (d > bizToday(s)) return toast(t('You cannot close a day that has not come yet'));
  const diff = Math.round((counted - (opening + l.cashIn - l.cashOut)) * 100) / 100;
  db.closes[closeKey(s.id, d)] = { ...db.closes[closeKey(s.id, d)], opening, counted, diff, note: f.elements.note.value.trim(), locked: true };
  done('Day closed');
};
ACT.reopen = () => {
  if (!confirm(t('Reopen the day? This will be recorded.'))) return;
  const c = db.closes[closeKey(me().id, ov.date)]; c.locked = false; c.reopened = (c.reopened || 0) + 1; done();
};
FORM.move = f => {
  const s = me(), date = bizToday(s), amount = num(f.elements.amount.value), type = f.elements.type.value, barber = f.elements.barber?.value || '';
  if (!(amount > 0)) return toast(t('Enter the amount'));
  if (type !== 'expense' && !barber) return toast(ts(s, 'Pick the {staff}'));
  if (locked(s, date)) return;
  db.moves.push({ id: uid(), shopId: s.id, date, type, amount, barberId: type === 'expense' ? '' : barber, note: f.elements.note.value.trim() });
  done('Recorded');
};
const mineProduct = id => db.products.find(p => p.id === id && p.shopId === me()?.id);
ACT.sell = el => {
  const p = mineProduct(el.dataset.id);
  modal(`<h3>${t('Sell {name}', { name: esc(dn(me(), p.name)) })}</h3><form data-form="sell" data-id="${esc(p.id)}">${field('Quantity', 'name="qty" inputmode="numeric" value="1"')}<label>${t('Payment method')}<select name="method">${methodOptions()}</select></label><button class="btn acc">${t('OK')}</button></form>`);
};
FORM.sell = f => {
  const s = me(), p = mineProduct(f.dataset.id), qty = num(f.elements.qty.value), date = bizToday(s);
  if (!Number.isInteger(qty) || qty < 1 || qty > p.qty) return toast(t('Not enough stock'));
  if (locked(s, date)) return;
  p.qty -= qty; db.sales.push({ id: uid(), shopId: s.id, productId: p.id, qty, amount: qty * p.price, cost: qty * p.cost, method: f.elements.method.value, date });
  done('Sold');
};
ACT.count = el => {
  const p = mineProduct(el.dataset.id);
  modal(`<h3>${t('Count {name}', { name: esc(dn(me(), p.name)) })}</h3><p>${t('In system: {n}', { n: p.qty })}</p><form data-form="count" data-id="${esc(p.id)}">${field('Actual number on the shelf', 'name="qty" inputmode="numeric" required')}<button class="btn acc">${t('Save count')}</button></form>`);
};
FORM.count = f => {
  const s = me(), p = mineProduct(f.dataset.id), counted = num(f.elements.qty.value);
  if (!Number.isInteger(counted)) return toast(t('Enter a whole number'));
  (s.counts ||= []).push({ date: bizToday(s), name: p.name, system: p.qty, counted }); p.qty = counted; done('Count saved');
};
FORM.product = f => {
  const s = me(), el = f.elements, name = el.name.value.trim(), price = num(el.price.value), cost = num(el.cost.value), qty = num(el.qty.value);
  if (!name || [price, cost].some(Number.isNaN) || !Number.isInteger(qty)) return toast(t('Check the details'));
  const p = db.products.find(x => x.shopId === s.id && (x.name === name || dn(s, x.name) === name));
  if (p) Object.assign(p, { price, cost, qty: p.qty + qty }); else db.products.push({ id: uid(), shopId: s.id, name, price, cost, qty });
  done('Saved');
};
function remindersCard(s) {
  const due = db.bookings.filter(b => b.shopId === s.id && b.phone).map(b => ({ b, key: dueReminder(b, s) })).filter(o => o.key).sort((a, b) => minutesLeft(a.b, s) - minutesLeft(b.b, s));
  if (!due.length) return '';
  return `<div class="card"><h3>⏰ ${t('Reminders to send now: {n}', { n: due.length })}</h3>${due.map(({ b, key }) => `<div class="row between"><span>${esc(b.name)} · ${whenText(b)} <span class="tag">${t(key === 'r2' ? '2 hours before' : '1 day before')}</span></span>
    <a class="btn sm" target="_blank" rel="noopener" data-act="reminded" data-id="${esc(b.id)}" data-v="${key}" href="${waLink(s, b.phone)}?text=${encodeURIComponent(reminderText(s, b))}">${t('WhatsApp reminder')}</a></div>`).join('')}</div>`;
}
ACT.reminded = el => { const b = mineBooking(el.dataset.id); if (b) { b[el.dataset.v] = true; save(); setTimeout(() => render(true), 400); } };
FORM.loyalty = f => {
  const n = num(f.elements.n.value);
  if (!Number.isInteger(n) || n > 100) return toast(t('Enter a whole number'));
  me().loyalty = n; done('Saved');
};
FORM.payto = f => {
  const s = me(), deposit = num(f.elements.deposit.value || '0');
  if (!(deposit >= 0)) return toast(t('Check the details'));
  ['instapay', 'wallet'].forEach(m => { if (f.elements[m]) s.pay[m] = f.elements[m].value.trim(); }); s.deposit = deposit; done('Saved');
};
FORM.hours = f => {
  const offDays = [...f.querySelectorAll('[name=off]:checked')].map(x => +x.value);
  if (offDays.length === 7) return toast(t('You need at least one working day'));
  Object.assign(me(), { open: f.elements.open.value, close: f.elements.close.value, offDays }); done('Saved');
};
FORM.service = f => {
  const s = me(), name = f.elements.name.value.trim(), dur = f.elements.dur.value.trim() ? num(f.elements.dur.value) : 30, price = num(f.elements.price.value);
  if (!name || !Number.isInteger(dur) || dur < 5 || dur > 480 || Number.isNaN(price)) return toast(t('Check the duration and price'));
  const addonOf = f.elements.addon?.value || '';
  const x = s.services.find(v => (v.name === name || dn(s, v.name) === name) && (!addonsReady || (v.addonOf || '') === addonOf));
  if (x) Object.assign(x, { dur, price }); else s.services.push({ id: uid(), name, dur, price, addonOf });
  done('Saved');
};
ACT['del-svc'] = el => { if (!confirm(t('Delete this service?'))) return; const s = me(); s.services = s.services.filter(x => x.id !== el.dataset.id && x.addonOf !== el.dataset.id); done(); };
FORM.barber = f => {
  const s = me(), name = f.elements.name.value.trim(), commission = num(f.elements.commission.value);
  if (!name || !(commission <= 100)) return toast(t('Commission is from 0 to 100'));
  const b = s.barbers.find(v => v.name === name || dn(s, v.name) === name);
  if (b) b.commission = commission; else s.barbers.push({ id: uid(), name, commission, active: true });
  done('Saved');
};
ACT['toggle-barber'] = el => { const b = me().barbers.find(x => x.id === el.dataset.id); b.active = !b.active; done(); };
ACT.print = () => print();
ACT.csv = () => {
  const s = me(), cell = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [[typeOf(s).staffTitle, 'Clients served', 'Revenue', 'Commission', 'Tips', 'Advances', 'Paid out', 'Still owed'].map(k => t(k)),
    ...barberStatement(s, ov.from, ov.to).map(r => [dn(s, r.barber.name), r.clients, r.revenue, r.commission, r.tips, r.advances, r.payouts, r.due])];
  download(`barbers-${ov.from}-${ov.to}.csv`, '\ufeff' + rows.map(r => r.map(v => typeof v === 'number' ? v : cell(v)).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
};
ACT.backup = () => download(`bookvo-backup-${now(me()).date}.json`, JSON.stringify(db), 'application/json');
document.addEventListener('change', async e => {
  if (e.target.dataset.on !== 'restore' || !e.target.files[0]) return;
  try {
    const d = JSON.parse(await e.target.files[0].text());
    if (!validDb(d)) throw new Error('bad');
    if (!confirm(t('All current data will be replaced. Are you sure?'))) return;
    db = d; upgrade(db); save(); sessionStorage.removeItem('miaadak.owner'); render(); toast(t('Restored'));
  } catch (err) { toast(t('That file is not valid')); }
});
