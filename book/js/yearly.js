/* "الجرد السنوي": سنة أو نص سنة، تقفيل الأيام، شهر بشهر، ومؤشرات كل واحد بشرحه. كله من سجلات المكان. */
(() => {
const view_ = { year: null, part: 'all' };
const PARTS = { all: ['01-01', '12-31'], h1: ['01-01', '06-30'], h2: ['07-01', '12-31'] };
const percent = (a, b) => b ? Math.round(a / b * 100) : null;
const monthName = m => dateFmt(`2026-${String(m).padStart(2, '0')}-15`, { month: 'long' });
const later = (a, b) => a > b ? a : b, earlier = (a, b) => a < b ? a : b;
/* نسبة الشغل: المحجوز من المتاح. من أول يوم فيه شغل، عشان مكان فتح في نص السنة مايتظلمش */
function occupancy(s, from, to) {
  const list = db.bookings.filter(b => b.shopId === s.id && ['arrived', 'done'].includes(b.status) && inRange(b.date, from, to));
  if (!list.length) return null;
  const start = list.reduce((a, b) => earlier(a, b.date), to);
  if (modeOf(s) === 'seats') return percent(sum(list, b => b.seats || 0), sum(s.trips.filter(x => inRange(x.date, start, to)), x => x.seats));
  let open = 0;
  for (let d = start; d <= to; d = addDays(d, 1)) if (!s.offDays.includes(weekday(d))) open++;
  if (modeOf(s) === 'daily') return percent(sum(list, b => b.days || 0), sum(mainServices(s), x => x.qty) * daysBetween(start, to));
  const { open: o, close } = hours(s);
  return percent(sum(list, b => b.dur), open * (close - o) * Math.max(1, s.barbers.filter(b => b.active).length));
}
function period(s, from, to) {
  const st = statement(s, from, to), l = st.l;
  const active = new Set([...l.paid.map(b => b.pay.date), ...l.sales.map(x => x.date), ...l.moves.map(m => m.date)]);
  const closes = Object.entries(db.closes).filter(([k, c]) => c.locked && k.startsWith(s.id + '|') && inRange(k.split('|')[1], from, to)).map(([k, c]) => [k.split('|')[1], c]);
  const closed = new Set(closes.map(c => c[0]));
  const mine = db.bookings.filter(b => b.shopId === s.id && inRange(b.date, from, to));
  const visitsBy = {};
  db.bookings.filter(b => b.shopId === s.id && b.status === 'done' && b.phone && b.date <= to).forEach(b => visitsBy[b.phone] = (visitsBy[b.phone] || 0) + 1);
  const phones = [...new Set(l.paid.map(b => b.phone).filter(Boolean))];
  const done = mine.filter(b => b.status === 'done').length, missed = mine.filter(b => b.status === 'noshow').length;
  return { ...st, visits: l.paid.length, activeDays: active.size, closedDays: [...active].filter(d => closed.has(d)).length,
    short: -sum(closes.filter(c => c[1].diff < 0), c => c[1].diff), over: sum(closes.filter(c => c[1].diff > 0), c => c[1].diff),
    again: percent(phones.filter(p => visitsBy[p] > 1).length, phones.length), missRate: percent(missed, done + missed), busy: occupancy(s, from, to) };
}
function data() {
  const s = me(), today = bizToday(s);
  view_.year ||= +today.slice(0, 4);
  const [a, z] = PARTS[view_.part], from = `${view_.year}-${a}`, to = earlier(`${view_.year}-${z}`, later(today, from));
  const now_ = period(s, from, to), before = period(s, `${view_.year - 1}${from.slice(4)}`, `${view_.year - 1}${to.slice(4).replace('02-29', '02-28')}`);
  const months = [];
  for (let m = +a.slice(0, 2); m <= +z.slice(0, 2); m++) {
    const first = `${view_.year}-${String(m).padStart(2, '0')}-01`;
    if (first > to) break;
    const last = addDays(m === 12 ? `${view_.year + 1}-01-01` : `${view_.year}-${String(m + 1).padStart(2, '0')}-01`, -1), x = statement(s, first, earlier(last, to));
    months.push({ name: monthName(m), revenue: x.revenue, spent: x.revenue - x.profit, profit: x.profit, visits: x.l.paid.length });
  }
  return { s, from, to, now_, before, months, signs: indicators(now_, before) };
}
/* كل مؤشر: القيمة، تقييمها (كويس / متوسط / محتاج شغل)، ومعناها بكلام بسيط */
function indicators(x, was) {
  const out = [], add = (name, value, shown, good, medium, meaning, tip, lowerIsBetter) => {
    if (value === null) return out.push({ name, shown: '—', level: 'none', meaning, tip: t('Not enough records yet.') });
    const level = (lowerIsBetter ? value <= good : value >= good) ? 'good' : (lowerIsBetter ? value <= medium : value >= medium) ? 'mid' : 'low';
    out.push({ name, shown, level, meaning, tip: level === 'good' ? '' : tip });
  };
  const pc = v => v === null ? '' : v + '%';
  add(t('How full you were'), x.busy, pc(x.busy), 60, 35, t('Of the time or places you had to sell, this much was booked.'), t('Offer a discount on your quiet days.'));
  const margin = percent(x.profit, x.revenue);
  add(t('Profit margin'), margin, pc(margin), 30, 10, t('What is left as profit from every 100 you take.'), t('Review your prices and biggest expenses.'));
  const growth = was.revenue ? percent(x.revenue - was.revenue, was.revenue) : null;
  add(t('Growth on last year'), growth, (growth > 0 ? '+' : '') + pc(growth), 10, 0, t('Your income against the same dates a year before.'), t('Bring back quiet clients from the Marketing tab.'));
  add(t('Clients who returned'), x.again, pc(x.again), 50, 30, t('Out of your clients, how many have visited more than once.'), t('Start a loyalty card and ask them to book again.'));
  add(t('Did not show up'), x.missRate, pc(x.missRate), 5, 10, t('Bookings where the client never came.'), t('Ask for a deposit in Settings.'), true);
  const spent = percent(x.l.expenses, x.revenue);
  add(t('Expenses out of income'), spent, pc(spent), 35, 55, t('How much of your income goes on expenses.'), t('Check where the money went in My accountant.'), true);
  const closing = percent(x.closedDays, x.activeDays);
  add(t('Days you closed'), closing, pc(closing), 90, 60, t('Working days that had their daily close.'), t('Close each day so the drawer stays right.'));
  return out;
}
const LEVEL = { good: 'Good', mid: 'Fair', low: 'Needs work', none: 'No data' };

PAGES.yearly = () => {
  const { s, from, to, now_, before, months, signs } = data(), thisYear = +bizToday(s).slice(0, 4);
  const chip = (act, v, label, on) => `<button class="btn sm ${on ? '' : 'line'}" data-act="${act}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
  const change = (a, b) => { const v = b ? Math.round((a - b) / Math.abs(b) * 100) : null; return v === null ? '' : `<small class="${v < 0 ? 'bad-t' : 'good'}"><bdi>${v > 0 ? '+' : ''}${v}%</bdi></small>`; };
  const kpi = (label, value, extra = '') => `<div class="stat"><b><bdi>${value}</bdi></b><span>${label} ${extra}</span></div>`;
  const total = sum(months, m => m.revenue), worked = months.filter(m => m.revenue);
  const sorted = [...worked].sort((a, b) => b.revenue - a.revenue), stock = db.products.filter(p => p.shopId === s.id);
  const line = (label, value) => `<div class="pl"><span>${label}</span><b><bdi>${value}</bdi></b></div>`;
  return `<div class="report">
   <div class="row noprint">${[thisYear, thisYear - 1, thisYear - 2].map(y => chip('yyear', y, y, y === view_.year)).join('')}</div>
   <div class="row noprint">${[['all', 'Whole year'], ['h1', 'First half'], ['h2', 'Second half']].map(([k, v]) => chip('ypart', k, t(v), k === view_.part)).join('')}</div>
   <div class="row noprint"><button class="btn" data-act="yxlsx">${t('Download Excel')}</button><button class="btn line" data-act="pdf">${t('Save as PDF')}</button></div>
   <p class="print-head"><b>${esc(dn(s, s.name))}</b> · ${from} → ${to}</p>
   <div class="stats">${kpi(t('Revenue'), cash(now_.revenue), change(now_.revenue, before.revenue))}${kpi(t('Shop net profit'), cash(now_.profit), change(now_.profit, before.profit))}${kpi(t('Paid visits'), now_.visits, change(now_.visits, before.visits))}${kpi(t('Expenses'), cash(now_.l.expenses), '')}</div>
   <div class="card"><h3>${t('Your indicators')}</h3>${signs.map(x => `<div class="sign ${x.level}"><div class="row between"><b>${x.name}</b><span><bdi>${x.shown}</bdi> <em>${t(LEVEL[x.level])}</em></span></div><p>${x.meaning}${x.tip ? ` <strong>${x.tip}</strong>` : ''}</p></div>`).join('')}
     <p class="mut">${t('The limits are general rules of thumb, not a standard for your trade.')}</p></div>
   <div class="card"><h3>${t('Month by month')}</h3>${sorted.length ? `<p>${t('Best month: {a}. Quietest month: {b}.', { a: sorted[0].name, b: sorted.at(-1).name })}</p>` : `<p class="mut">${t('Nothing in this period.')}</p>`}
     ${worked.map(m => `<div class="hbar wide"><span>${m.name}</span><i style="width:${percent(m.revenue, sorted[0].revenue)}%"></i><b>${cash(m.revenue)}</b></div>`).join('')}
     <div class="scroll">${table([t('Month'), t('Revenue'), t('Spent'), t('Net profit'), t('Share of the period')], months.map(m => [m.name, cash(m.revenue), cash(m.spent), `<bdi>${cash(m.profit)}</bdi>`, (percent(m.revenue, total) ?? 0) + '%']))}</div></div>
   <div class="card"><h3>${t('Closing and drawer')}</h3>${line(t('Days with work'), now_.activeDays)}${line(t('Days closed'), now_.closedDays)}${line(t('Days not closed'), now_.activeDays - now_.closedDays)}${line(t('Total drawer shortage'), cash(now_.short))}${line(t('Total drawer surplus'), cash(now_.over))}</div>
   <div class="card"><h3>${t('Stock inventory')}</h3>${line(t('Product sales'), cash(now_.l.products))}${line(t('Profit from products'), cash(now_.l.products - now_.l.productCost))}${line(t('Stock at purchase price'), cash(sum(stock, p => p.qty * p.cost)))}${line(t('Stock at selling price'), cash(sum(stock, p => p.qty * p.price)))}
     ${stock.length ? table([t('Product'), t('In stock')], stock.map(p => [esc(dn(s, p.name)), p.qty])) : ''}<p class="mut">${t('Stock values are as of today.')}</p></div></div>`;
};
ACT.yyear = el => { view_.year = +el.dataset.v; render(true); };
ACT.ypart = el => { view_.part = el.dataset.v; render(true); };
ACT.yxlsx = () => {
  const { s, from, to, now_, months, signs } = data();
  const stock = db.products.filter(p => p.shopId === s.id);
  download(`inventory-${from}-${to}.xlsx`, workbook([
    [t('Summary'), [[t('Item'), t('Value')], [t('From'), from], [t('To'), to], [t('Revenue'), now_.revenue], [t('Commissions'), now_.commission], [t('Expenses'), now_.l.expenses], [t('Net profit'), now_.profit], [t('Paid visits'), now_.visits], [t('Days closed'), now_.closedDays], [t('Days not closed'), now_.activeDays - now_.closedDays], [t('Total drawer shortage'), now_.short], [t('Total drawer surplus'), now_.over]]],
    [t('Month by month'), [[t('Month'), t('Revenue'), t('Spent'), t('Net profit'), t('Paid visits')], ...months.map(m => [m.name, m.revenue, m.spent, m.profit, m.visits])]],
    [t('Your indicators'), [[t('Item'), t('Value'), t('Rating'), t('What it means')], ...signs.map(x => [x.name, x.shown, t(LEVEL[x.level]), `${x.meaning} ${x.tip}`.trim()])]],
    [t('Stock inventory'), [[t('Product'), t('In stock'), t('Cost'), t('Price')], ...stock.map(p => [dn(s, p.name), p.qty, p.cost, p.price])]]
  ], document.documentElement.dir === 'rtl'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
};
TABS.yearly = 'Year inventory';
})();
