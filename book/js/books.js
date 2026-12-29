/* "محاسبي": قايمة المكسب والخسارة والتنبيهات، محسوبة من نفس سجلات الحسابات. */
{
  const [first, ...rest] = Object.entries(TABS);
  Object.keys(TABS).forEach(k => delete TABS[k]);
  Object.assign(TABS, Object.fromEntries([first, ['books', 'My accountant'], ...rest]));
}
function statement(s, from, to) {
  const l = ledger(s.id, from, to);
  const commission = sum(barberStatement(s, from, to), r => r.commission);
  const revenue = l.services + l.products, gross = revenue - l.productCost;
  return { l, revenue, commission, gross, profit: gross - commission - l.expenses };
}
const daysBetween = (a, z) => dayIndex(z) - dayIndex(a) + 1;
function advice(s) {
  const today = bizToday(s), from = addDays(today, -13), out = [];
  const add = (level, text, tab) => out.push({ level, text, tab });
  const forgotten = db.bookings.filter(b => b.shopId === s.id && ['booked', 'arrived'].includes(b.status) && b.date < today).length;
  if (forgotten) add('bad', t('{n} past bookings were never checked out, so their money is not counted', { n: forgotten }), 'today');
  const open = [];
  for (let d = from; d < today; d = addDays(d, 1)) { const l = ledger(s.id, d, d); if ((l.paid.length || l.sales.length || l.moves.length) && !isClosed(s.id, d)) open.push(d); }
  if (open.length) add('warn', t('{n} days were not closed, the last one is {day}', { n: open.length, day: dayName(open.at(-1)) }), 'close');
  const diff = sum(Object.entries(db.closes).filter(([k]) => k.startsWith(s.id + '|') && k.split('|')[1] >= from), ([, c]) => c.diff);
  if (diff < 0) add('bad', t('The drawer was short by {amount} over the last two weeks', { amount: cash(-diff) }), 'close');
  const low = db.products.filter(p => p.shopId === s.id && p.qty <= 2);
  if (low.length) add('warn', t('Almost out of stock: {names}', { names: low.map(p => esc(dn(s, p.name))).join('، ') }), 'stock');
  const owed = sum(barberStatement(s, today.slice(0, 8) + '01', today), r => Math.max(0, r.due));
  if (owed) add('info', t('You owe your team {amount} this month', { amount: cash(owed) }), 'barbers');
  const m = statement(s, today.slice(0, 8) + '01', today);
  if (m.profit < 0) add('bad', t('This month is at a loss so far'), 'money');
  if (m.revenue && m.l.expenses > m.revenue / 2) add('warn', t('Expenses are more than half of your income this month'), 'money');
  if (m.revenue && m.l.discounts > m.revenue / 10) add('warn', t('Discounts are more than 10% of your income this month'), 'reports');
  if (!out.length) add('good', t('Everything is in order. Nothing needs you right now.'));
  return out;
}
const QUICK = ['Rent', 'Electricity', 'Water', 'Gas', 'Internet and phone', 'Salaries', 'Supplies', 'Cleaning supplies', 'Maintenance', 'Equipment', 'Hospitality', 'Transport', 'Marketing', 'Subscriptions', 'Taxes and fees'];
PAGES.books = (s, today) => {
  const from = ov.from, to = ov.to, now_ = statement(s, from, to), len = Math.max(1, daysBetween(from, to));
  const prev = statement(s, addDays(from, -len), addDays(from, -1));
  const change = prev.profit ? Math.round((now_.profit - prev.profit) / Math.abs(prev.profit) * 100) : null;
  const line = (label, value, cls = '') => `<div class="pl ${cls}"><span>${label}</span><b><bdi>${cash(value)}</bdi></b></div>`;
  const groups = {};
  now_.l.moves.filter(m => m.type === 'expense').forEach(m => { const k = m.note || t('Other'); groups[k] = (groups[k] || 0) + m.amount; });
  const stock = db.products.filter(p => p.shopId === s.id);
  const month = statement(s, today.slice(0, 8) + '01', today), elapsed = +today.slice(8), inMonth = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).getUTCDate();
  return `<div class="card net ${now_.profit < 0 ? 'loss' : ''}"><span>${t(now_.profit < 0 ? 'Net loss' : 'Net profit')}</span><b><bdi>${cash(Math.abs(now_.profit))}</bdi></b>
     <small>${change === null ? t('No earlier period to compare with') : t(change >= 0 ? 'Up {n}% on the period before' : 'Down {n}% on the period before', { n: Math.abs(change) })}</small></div>
   <div class="row periods">${[['today', 'Today'], ['month', 'This month'], ['last', 'Last month']].map(([k, v]) => `<button class="btn line sm" data-act="period" data-v="${k}">${t(v)}</button>`).join('')}</div>${range()}
   <div class="card"><h3>${t('Things to take care of')}</h3>${advice(s).map(a => `<div class="advice ${a.level}"><span>${a.text}</span>${a.tab ? `<a class="btn line sm" href="#/owner/${a.tab}">${t('Open')}</a>` : ''}</div>`).join('')}</div>
   <div class="card"><h3>${t('Profit and loss')}</h3>${line(t('Income from services'), now_.l.services)}${line(t('Product sales'), now_.l.products)}${line(t('Cost of products sold'), -now_.l.productCost)}${line(t('Commissions'), -now_.commission)}${line(t('Expenses'), -now_.l.expenses)}${line(t(now_.profit < 0 ? 'Net loss' : 'Net profit'), now_.profit, 'total')}
     <p class="mut">${t('Tips belong to your team and are not counted as your income.')}</p>
     <div class="row"><button class="btn sm" data-act="print">${t('Print')}</button><button class="btn line sm" data-act="pl-csv">${t('Download Excel')}</button></div></div>
   <div class="card"><h3>${t('Record an expense for today')}</h3><form data-form="move"><input type="hidden" name="type" value="expense">
     <label>${t('For what?')}<select name="note">${QUICK.map(k => `<option>${t(k)}</option>`).join('')}<option>${t('Other')}</option></select></label>${field('Amount', 'name="amount" inputmode="decimal" required')}<button class="btn">${t('Record')}</button></form>
     ${Object.keys(groups).length ? `<h3>${t('Where the money went')}</h3>${bars(Object.entries(groups).sort((a, b) => b[1] - a[1]).map(([k, v]) => [esc(k), v]))}` : ''}</div>
   <div class="card"><h3>${t('Stock value and outlook')}</h3>${line(t('Stock at purchase price'), sum(stock, p => p.qty * p.cost))}${line(t('Stock at selling price'), sum(stock, p => p.qty * p.price))}${line(t('Expected profit by month end (estimate)'), month.profit / elapsed * inMonth)}</div>`;
};
ACT.period = el => {
  const today = bizToday(me()), first = today.slice(0, 8) + '01';
  if (el.dataset.v === 'today') ov.from = ov.to = today;
  else if (el.dataset.v === 'month') { ov.from = first; ov.to = today; }
  else { ov.to = addDays(first, -1); ov.from = ov.to.slice(0, 8) + '01'; }
  render(true);
};
ACT['pl-csv'] = () => {
  const x = statement(me(), ov.from, ov.to), cell = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [['Income from services', x.l.services], ['Product sales', x.l.products], ['Cost of products sold', -x.l.productCost], ['Commissions', -x.commission], ['Expenses', -x.l.expenses], ['Net profit', x.profit]];
  download(`profit-${ov.from}-${ov.to}.csv`, '\ufeff' + rows.map(([k, v]) => `${cell(t(k))},${v}`).join('\r\n'), 'text/csv;charset=utf-8');
};
