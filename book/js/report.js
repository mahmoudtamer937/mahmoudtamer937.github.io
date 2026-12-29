/* التقرير الشامل لصاحب النشاط: أرقام ورسومات وتحليل وخطة تسويق، وتصدير Excel و PDF. كله محسوب من سجلاته. */
(() => {
const pct = (now_, was) => was ? Math.round((now_ - was) / Math.abs(was) * 100) : null;
const weekday = d => new Date(dayIndex(d) * 864e5).getUTCDay();
const weekdayName = n => dateFmt(addDays('2026-01-04', n), { weekday: 'long' }); // 2026-01-04 يوم أحد
const top = obj => Object.entries(obj).sort((a, b) => b[1] - a[1]);
const add = (o, k, v) => o[k] = (o[k] || 0) + v;

function figures(s, from, to) {
  const st = statement(s, from, to), l = st.l;
  const days = {}, dayVisits = {}, svc = {}, svcMoney = {}, week = {}, hours = {}, methods = {};
  l.paid.forEach(b => {
    add(days, b.pay.date, net(b)); add(dayVisits, b.pay.date, 1); add(week, weekday(b.pay.date), 1); add(hours, Math.floor(b.start / 60) || 0, 1);
    const list = sum(b.services, x => x.price || 0) || 1;
    b.services.forEach(x => { add(svc, x.name, 1); add(svcMoney, x.name, Math.round(net(b) * (x.price || 0) / list)); });
  });
  l.sales.forEach(x => add(days, x.date, x.amount));
  Object.entries(l.methods).forEach(([k, v]) => methods[k] = v);
  const mine = db.bookings.filter(b => b.shopId === s.id && inRange(b.date, from, to));
  const done = mine.filter(b => b.status === 'done').length, missed = mine.filter(b => b.status === 'noshow').length;
  const phones = new Set(l.paid.map(b => b.phone).filter(Boolean));
  const before = new Set(db.bookings.filter(b => b.shopId === s.id && b.status === 'done' && b.date < from).map(b => b.phone));
  const returning = [...phones].filter(p => before.has(p)).length;
  return { ...st, days, dayVisits, svc, svcMoney, week, hours, methods, visits: l.paid.length, ticket: l.paid.length ? Math.round(l.services / l.paid.length) : 0,
    clients: phones.size, returning, fresh: phones.size - returning, missed, missRate: done + missed ? Math.round(missed / (done + missed) * 100) : 0 };
}

function insights(s, f, prev) {
  const out = [], say = (level, text) => out.push({ level, text });
  if (!f.visits && !f.l.sales.length) { say('warn', t('No paid visits in this period. Check out each client so the analysis has numbers to read.')); return out; }
  const change = pct(f.revenue, prev.revenue);
  if (change !== null) say(change >= 0 ? 'good' : 'bad', t(change >= 0 ? 'Income is up {n}% on the period before' : 'Income is down {n}% on the period before', { n: Math.abs(change) }));
  const week = top(f.week);
  if (week.length > 1) say('info', t('Your best day is {a} and your quietest is {b}', { a: weekdayName(+week[0][0]), b: weekdayName(+week.at(-1)[0]) }));
  const best = top(f.svcMoney)[0];
  if (best && f.l.services) say('info', t('{name} brings {n}% of your service income', { name: esc(dn(s, best[0])), n: Math.round(best[1] / f.l.services * 100) }));
  if (f.clients) say(f.returning * 2 >= f.clients ? 'good' : 'warn', t('{n}% of your clients came back again', { n: Math.round(f.returning / f.clients * 100) }));
  if (f.missRate >= 10) say('bad', t('{n}% of bookings did not show up. Send a reminder the day before.', { n: f.missRate }));
  if (f.revenue && f.l.expenses > f.revenue / 2) say('bad', t('Expenses are more than half of your income this month'));
  if (f.revenue && !f.l.products) say('warn', t('No product sales yet. Adding a few products raises each visit.'));
  return out;
}

function plan(s, f, from, to) {
  const lost = clientList(s).filter(c => SEGMENTS.lost.test(c, s)).length, vip = clientList(s).filter(c => c.visits >= 3).length;
  const ticket = f.ticket || Math.min(...mainServices(s).map(x => x.price).filter(p => p > 0), Infinity) || 0;
  const open = [0, 1, 2, 3, 4, 5, 6].filter(d => !s.offDays.includes(d)), quiet = open.sort((a, b) => (f.week[a] || 0) - (f.week[b] || 0))[0] ?? 0;
  const best = top(f.svcMoney)[0], service = best ? dn(s, best[0]) : s.services[0] ? dn(s, s.services[0].name) : '';
  const monthly = Math.round(f.revenue / Math.max(1, daysBetween(from, to)) * 30);
  const weeks = [
    lost ? { title: t('Bring back {n} quiet clients', { n: lost }), how: t('Send them the ready message from the Marketing tab.'), goal: t('If 1 in 5 returns, that is about {amount}', { amount: cash(Math.round(lost / 5) * ticket) }) }
      : { title: t('Collect every client number'), how: t('Record walk-in clients with their mobile so you can invite them back.'), goal: t('Every visit has a mobile number') },
    { title: t('Fill {day}, your quietest day', { day: weekdayName(quiet) }), how: t('A 10% offer on that day only. Post it as a story with your QR code.'), goal: t('{n} extra visits this week', { n: Math.max(3, Math.round(f.visits / Math.max(1, daysBetween(from, to)) * 2)) }) },
    { title: t('Make each visit worth more'), how: t('Offer an add-on or a product with {name}.', { name: service }), goal: ticket ? t('Raise the average visit from {a} to {b}', { a: cash(ticket), b: cash(Math.round(ticket * 1.1)) }) : t('Sell one add-on a day') },
    vip ? { title: t('Turn {n} regulars into your advertisers', { n: vip }), how: t('Ask them to bring a friend and to leave a review. Reward them on the loyalty card.'), goal: t('{n} new clients', { n: Math.max(2, Math.round(vip / 4)) }) }
      : { title: t('Start a loyalty card'), how: t('Turn it on in Settings: a free visit after a number of visits.'), goal: t('Give it to every client') }
  ];
  return { weeks, monthly, target: Math.round(monthly * 1.1) };
}

const mbars = (rows, fmt = cash) => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.length ? rows.map(([label, v]) => `<div class="hbar wide"><span>${label}</span><i style="width:${Math.round(v / max * 100)}%"></i><b>${fmt(v)}</b></div>`).join('') : `<p class="mut">${t('Nothing in this period.')}</p>`; };
const delta = v => v === null ? '' : `<small class="${v < 0 ? 'bad-t' : 'good'}"><bdi>${v > 0 ? '+' : ''}${v}%</bdi></small>`;

function data() {
  const s = me(), from = ov.from, to = ov.to, len = Math.max(1, daysBetween(from, to));
  const f = figures(s, from, to), prev = figures(s, addDays(from, -len), addDays(from, -1));
  return { s, from, to, f, prev, tips: insights(s, f, prev), mk: plan(s, f, from, to) };
}

PAGES.reports = () => {
  const { s, from, to, f, prev, tips, mk } = data();
  const kpi = (label, value, change = null) => `<div class="stat"><b>${value}</b><span>${label} ${delta(change)}</span></div>`;
  const card = (title, body) => `<div class="card"><h3>${title}</h3>${body}</div>`;
  return `<div class="report">
   <div class="row periods">${[['today', 'Today'], ['month', 'This month'], ['last', 'Last month']].map(([k, v]) => `<button class="btn line sm" data-act="period" data-v="${k}">${t(v)}</button>`).join('')}</div>${range()}
   <div class="row noprint"><button class="btn" data-act="xlsx">${t('Download Excel')}</button><button class="btn line" data-act="pdf">${t('Save as PDF')}</button></div>
   <p class="print-head"><b>${esc(dn(s, s.name))}</b> · ${from} → ${to}</p>
   <div class="stats">${kpi(t('Revenue'), cash(f.revenue), pct(f.revenue, prev.revenue))}${kpi(t('Shop net profit'), `<bdi class="${f.profit < 0 ? 'bad-t' : ''}">${cash(f.profit)}</bdi>`, pct(f.profit, prev.profit))}${kpi(t('Paid visits'), f.visits, pct(f.visits, prev.visits))}${kpi(t('Average visit'), cash(f.ticket), pct(f.ticket, prev.ticket))}${kpi(t('New clients'), f.fresh)}${kpi(t('Returning clients'), f.returning)}${kpi(t('Did not show up'), f.missRate + '%')}${kpi(t('Expenses'), cash(f.l.expenses), pct(f.l.expenses, prev.l.expenses))}</div>
   ${card(t('What your numbers say'), tips.map(a => `<div class="advice ${a.level}"><span>${a.text}</span></div>`).join('') || `<p class="mut">${t('Nothing in this period.')}</p>`)}
   ${card(t('Your marketing plan for the next 4 weeks'), `${mk.monthly ? `<p>${t('At this pace you make about {a} a month. Aim for {b}.', { a: cash(mk.monthly), b: cash(mk.target) })}</p>` : ''}${mk.weeks.map((w, i) => `<div class="week"><span>${t('Week {n}', { n: i + 1 })}</span><b>${esc(w.title)}</b><p>${esc(w.how)}</p><small>${t('Goal')}: ${w.goal}</small></div>`).join('')}<p class="mut">${t('Goals and amounts are estimates to work towards, not promises.')}</p><a class="btn line sm noprint" href="#/owner/grow">${t('Marketing')}</a>`)}
   ${card(t('Daily revenue'), mbars(Object.keys(f.days).sort().slice(-31).map(d => [dayName(d), f.days[d]])))}
   ${card(t('Income by service'), mbars(top(f.svcMoney).slice(0, 8).map(([k, v]) => [esc(dn(s, k)), v])))}
   ${card(ts(s, 'Income by {staff}'), mbars(barberStatement(s, from, to).filter(r => r.revenue).map(r => [esc(dn(s, r.barber.name)), r.revenue])))}
   ${card(t('How clients pay'), mbars(top(f.methods).map(([k, v]) => [t(METHODS[k] || k), v])))}
   ${card(t('Your busiest days'), mbars(Object.entries(f.week).map(([k, v]) => [weekdayName(+k), v]), v => v))}
   ${card(t('Your busiest hours'), mbars(Object.entries(f.hours).map(([h, v]) => [time12(h * 60), v]), v => v))}</div>`;
};

/* ملف Excel حقيقي (xlsx) من غير مكتبات: ملفات XML جوه zip من غير ضغط */
const xml = v => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = [];
  const rec = (...f) => { const out = []; for (const [v, n] of f) for (let i = 0; i < n; i++) out.push(v >>> (8 * i) & 255); return new Uint8Array(out); };
  let at = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), d = typeof text === 'string' ? enc.encode(text) : text, c = crc32(d);
    const head = rec([0x04034b50, 4], [20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]);
    dir.push(rec([0x02014b50, 4], [20, 2], [20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2], [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), n);
    parts.push(head, n, d); at += head.length + n.length + d.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0);
  return new Blob([...parts, ...dir, rec([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])]);
}
function workbook(sheets, rtl, art) {
  const col = i => String.fromCharCode(65 + i), head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const sheet = rows => `${head}<worksheet ${ns}><sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ''}/></sheetViews><cols>${rows[0].map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(60, Math.max(12, ...rows.map(r => String(r[i] ?? '').length + 4)))}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, y) => `<row r="${y + 1}"${r.tall ? ' ht="40" customHeight="1"' : ''}>${r.map((v, x) => typeof v === 'number' && Number.isFinite(v) ? `<c r="${col(x)}${y + 1}"${y && !r.bold ? '' : ' s="1"'}><v>${v}</v></c>` : `<c r="${col(x)}${y + 1}" t="inlineStr"${y && !r.bold ? '' : ' s="1"'}><is><t xml:space="preserve">${xml(v ?? '')}</t></is></c>`).join('')}</row>`).join('')}</sheetData>${art ? `<drawing xmlns:r="${rel}" r:id="rId1"/>` : ''}</worksheet>`;
  const links = (id, kind, target) => `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="${id}" Type="${rel}/${kind}" Target="${target}"/></Relationships>`;
  /* اللوجو في أول خانة من كل ورقة (مقاسه بوحدة EMU: البكسل = 9525) */
  const size = art && `cx="${art.w * 9525}" cy="${art.h * 9525}"`;
  const picture = art && `${head}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${rel}"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>47625</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>19050</xdr:rowOff></xdr:from><xdr:ext ${size}/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Bookvo" descr="Bookvo"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;
  const extra = !art ? [] : [['xl/media/logo.png', art.bytes], ...sheets.flatMap((_, i) => [
    [`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, links('rId1', 'drawing', `../drawings/drawing${i + 1}.xml`)],
    [`xl/drawings/drawing${i + 1}.xml`, picture],
    [`xl/drawings/_rels/drawing${i + 1}.xml.rels`, links('rId1', 'image', '../media/logo.png')]
  ])];
  const drawTypes = !art ? '' : '<Default Extension="png" ContentType="image/png"/>' + sheets.map((_, i) => `<Override PartName="/xl/drawings/drawing${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join('');
  const type = (part, kind) => `<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${kind}+xml"/>`;
  return zip([
    ['[Content_Types].xml', `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${type('/xl/workbook.xml', 'sheet.main')}${type('/xl/styles.xml', 'styles')}${sheets.map((_, i) => type(`/xl/worksheets/sheet${i + 1}.xml`, 'worksheet')).join('')}${drawTypes}</Types>`],
    ['_rels/.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${head}<workbook ${ns} xmlns:r="${rel}"><sheets>${sheets.map(([n], i) => `<sheet name="${xml(n.replace(/[\\/?*\[\]:]/g, ' ').slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${head}<styleSheet ${ns}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map(([, rows], i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(rows)]),
    ...extra
  ]);
}

ACT.xlsx = () => {
  const { s, from, to, f, tips, mk } = data(), plain = h => new DOMParser().parseFromString(h, 'text/html').body.textContent;
  const sheets = [
    [t('Summary'), [[t('Item'), t('Value')], [t('From'), from], [t('To'), to], [t('Income from services'), f.l.services], [t('Product sales'), f.l.products], [t('Cost of products sold'), f.l.productCost], [t('Commissions'), f.commission], [t('Expenses'), f.l.expenses], [t('Net profit'), f.profit], [t('Paid visits'), f.visits], [t('Average visit'), f.ticket], [t('New clients'), f.fresh], [t('Returning clients'), f.returning], [t('Did not show up') + ' %', f.missRate]]],
    [t('Daily revenue'), [[t('Day'), t('Amount'), t('Paid visits')], ...Object.keys(f.days).sort().map(d => [d, f.days[d], f.dayVisits[d] || 0])]],
    [t('Services'), [[t('Service'), t('Times'), t('Amount')], ...top(f.svcMoney).map(([k, v]) => [dn(s, k), f.svc[k], v])]],
    [t(typeOf(s).staffMany), [[t('Name'), t('Clients'), t('Revenue'), t('Commissions'), t('Due')], ...barberStatement(s, from, to).map(r => [dn(s, r.barber.name), r.clients, r.revenue, r.commission, r.due])]],
    [t('Clients'), [[t('Client'), t('Mobile'), t('Visits'), t('Spent'), t('Missed'), t('Last visit')], ...clientList(s).sort((a, b) => b.spent - a.spent).map(c => [c.name, c.phone, c.visits, c.spent, c.missed, c.last])]],
    [t('Expenses'), [[t('Day'), t('Type'), t('Details'), t('Amount')], ...f.l.moves.map(m => [m.date, ts(s, MOVES[m.type]), m.note || '', m.amount])]],
    [t('Marketing'), [[t('Week'), t('What to do'), t('How'), t('Goal')], ...mk.weeks.map((w, i) => [i + 1, w.title, w.how, plain(w.goal)])]],
    [t('Analysis'), [[t('What your numbers say')], ...tips.map(a => [plain(a.text)])]]
  ];
  download(`report-${from}-${to}.xlsx`, window.workbook(sheets, document.documentElement.dir === 'rtl'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
};
ACT.pdf = () => print();
window.workbook = workbook;
})();
