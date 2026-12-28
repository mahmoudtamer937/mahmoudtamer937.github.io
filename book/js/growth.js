/* تبويب "تسويق" لصاحب النشاط: كله محسوب من الحجوزات الموجودة، من غير جداول جديدة. */
/* التسويق تاني تبويب عشان يبان على الموبايل */
const [first, ...rest] = Object.entries(TABS);
Object.keys(TABS).forEach(k => delete TABS[k]);
Object.assign(TABS, Object.fromEntries([first, ['grow', 'Marketing'], ...rest]));
let seg = 'lost', captions = [];

const waText = text => `https://wa.me/?text=${encodeURIComponent(bookvoSign(text))}`;
const dayGap = (a, z) => dayIndex(z) - dayIndex(a);

function clientList(s) {
  const map = {}, today = bizToday(s);
  for (const b of db.bookings) {
    if (b.shopId !== s.id || !b.phone) continue;
    const c = map[b.phone] ||= { name: b.name, phone: b.phone, visits: 0, spent: 0, missed: 0, last: '', next: false };
    if (b.status === 'done') { c.visits++; c.spent += b.pay ? net(b) : b.total; if (b.date > c.last) { c.last = b.date; c.name = b.name; } }
    if (b.status === 'noshow') c.missed++;
    if (b.status === 'booked' && b.date >= today) c.next = true;
  }
  return Object.values(map);
}
const SEGMENTS = {
  lost: { label: 'Gone quiet', hint: 'Have not been back for a while', test: (c, s) => c.last && !c.next && dayGap(c.last, bizToday(s)) > cycleOf(s) * 1.5, msg: 'Hi {name}, we miss you at {shop}. Book your next visit: {link}' },
  vip: { label: 'Regulars', hint: '3 visits or more', test: c => c.visits >= 3, msg: 'Hi {name}, you are one of our favourite clients at {shop}. Book your usual time here: {link}' },
  fresh: { label: 'New', hint: 'One visit so far', test: c => c.visits === 1, msg: 'Hi {name}, thank you for visiting {shop}. Next time book in seconds: {link}' },
  risk: { label: 'Missed before', hint: 'Confirm with them before the appointment', test: c => c.missed > 0, msg: 'Hi {name}, please tell us if you cannot make your booking at {shop}, so someone else can take the time. {link}' }
};
const bars = rows => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.map(([label, n]) => `<div class="hbar"><span>${label}</span><i style="width:${Math.round(n / max * 100)}%"></i><b>${n}</b></div>`).join(''); };

function fillCard(s, today, link) {
  if (modeOf(s) !== 'time') return '';
  const dur = Math.min(...s.services.map(x => x.dur));
  if (!Number.isFinite(dur)) return '';
  const days = [today, addDays(today, 1)].map(d => ({ d, free: slots(s, '', d, dur) }));
  const pick = days.find(x => x.free.length);
  const text = pick ? t('Free times at {shop} on {day}: {times}. Book here: {link}', { shop: dn(s, s.name), day: dayName(pick.d), times: pick.free.slice(0, 4).map(x => time12(x.start)).join('، '), link }) : '';
  return `<div class="card"><h3>${t('Fill your empty times')}</h3>
    <div class="stats">${stat(t('Free times today'), days[0].free.length)}${stat(t('Free times tomorrow'), days[1].free.length)}</div>
    ${text ? `<p class="quote">${esc(text)}</p><a class="btn acc" target="_blank" rel="noopener" href="${waText(text)}">${t('Post on WhatsApp')}</a>` : `<p class="good">${t('Fully booked. Well done!')}</p>`}</div>`;
}
function segmentsCard(s, link) {
  const all = clientList(s), x = SEGMENTS[seg], list = all.filter(c => x.test(c, s)).sort((a, b) => b.spent - a.spent);
  return `<div class="card"><h3>${t('Your clients, sorted for you')}</h3>
    <div class="segs">${Object.entries(SEGMENTS).map(([k, v]) => `<button data-act="seg" data-id="${k}" class="${k === seg ? 'on' : ''}" aria-pressed="${k === seg}"><b>${all.filter(c => v.test(c, s)).length}</b>${t(v.label)}</button>`).join('')}</div>
    <p class="mut">${t(x.hint)}</p>
    ${list.slice(0, 30).map(c => `<div class="row between line-row"><span>${esc(c.name)} <span class="mut">${t('{n} visits', { n: c.visits })} · ${cash(c.spent)}</span></span><a class="btn line sm" target="_blank" rel="noopener" href="${waLink(s, c.phone)}?text=${encodeURIComponent(t(x.msg, { name: c.name, shop: dn(s, s.name), link }))}">${t('WhatsApp')}</a></div>`).join('') || `<p class="mut">${t('No one here yet.')}</p>`}</div>`;
}
function busyCard(s) {
  const list = db.bookings.filter(b => b.shopId === s.id && ACTIVE.includes(b.status));
  if (!list.length || modeOf(s) !== 'time') return '';
  const count = (keys, of) => keys.map(k => [k, list.filter(b => of(b) === k).length]);
  const weekdays = count([0, 1, 2, 3, 4, 5, 6], b => new Date(dayIndex(b.date) * 864e5).getUTCDay()).map(([k, n]) => [dateFmt(addDays('2026-01-04', k), { weekday: 'long' }), n]);
  const hrs = count([...new Set(list.map(b => Math.floor(b.start / 60)))].sort((a, b) => a - b), b => Math.floor(b.start / 60)).map(([h, n]) => [time12(h * 60), n]);
  const services = {};
  list.forEach(b => b.services.forEach(v => services[v.name] = (services[v.name] || 0) + 1));
  return `<div class="card"><h3>${t('Your busiest days')}</h3>${bars(weekdays)}</div>
    <div class="card"><h3>${t('Your busiest hours')}</h3>${bars(hrs)}</div>
    <div class="card"><h3>${t('Most wanted services')}</h3>${bars(Object.entries(services).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, c]) => [esc(dn(s, n)), c]))}</div>`;
}
function qrFor(text) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, 'M'); q.addData(text); q.make(); return q;
}
function kitCard(s, link) {
  const name = dn(s, s.name);
  captions = [
    t('Skip the waiting. Book your time at {shop} in seconds: {link}', { shop: name, link }),
    t('No more calls. Pick your service and time at {shop}: {link}', { shop: name, link }),
    t('This week at {shop}: reserve your place before it is gone. {link}', { shop: name, link })
  ];
  return `<div class="card"><h3>${t('Ready marketing kit')}</h3><p class="mut">${t('A poster for your door and a story for Instagram and Facebook, with your name and QR code.')}</p>
    <img class="qr" alt="${t('QR code for your booking page')}" src="${qrFor(link).createDataURL(6, 8)}">
    <div class="row"><button class="btn" data-act="poster" data-v="poster">${t('Download door poster')}</button><button class="btn line" data-act="poster" data-v="story">${t('Download story image')}</button></div>
    <h3 style="margin-top:18px">${t('Captions to copy')}</h3>${captions.map((c, i) => `<p class="quote">${esc(c)}</p><button class="btn line sm" data-act="copy" data-id="${i}">${t('Copy')}</button>`).join('')}</div>`;
}
PAGES.grow = (s, today) => { const link = shopLink(s.id); return fillCard(s, today, link) + segmentsCard(s, link) + kitCard(s, link) + busyCard(s); };

ACT.seg = el => { seg = el.dataset.id; render(true); };
ACT.copy = async el => { try { await navigator.clipboard.writeText(bookvoSign(captions[el.dataset.id])); toast(t('Copied')); } catch (e) { toast(t('Could not copy, select the text instead')); } };
ACT.poster = async el => {
  const s = me(), story = el.dataset.v === 'story', W = story ? 1080 : 1240, H = story ? 1920 : 1754;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), color = GROUP_COLORS[typeOf(s).group];
  await Promise.all(['800 80px Alexandria', '600 40px Alexandria'].map(f => document.fonts.load(f, 'احجز Book'))).catch(() => {});
  g.fillStyle = '#08302b'; g.fillRect(0, 0, W, H);
  g.fillStyle = color; g.fillRect(0, 0, W, 24);
  g.textAlign = 'center'; g.direction = LANGS[lang].dir;
  const line = (text, y, size, weight, fill) => { g.fillStyle = fill; let n = size; do { g.font = `${weight} ${n}px Alexandria, sans-serif`; n -= 2; } while (g.measureText(text).width > W - 120 && n > 20); g.fillText(text, W / 2, y); };
  const top = story ? 300 : 210;
  line(t(typeOf(s).label), top - 90, 40, 600, '#cfe3dd');
  line(dn(s, s.name), top + 20, 90, 800, '#ffffff');
  line(t('Book your time from your phone'), top + 130, 52, 600, '#f4a940');
  const q = qrFor(shopLink(s.id)), n = q.getModuleCount(), cell = Math.floor((story ? 640 : 720) / (n + 8)), size = cell * (n + 8), x = (W - size) / 2, y = top + 220;
  g.fillStyle = '#ffffff'; g.fillRect(x, y, size, size);
  g.fillStyle = '#08302b';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x + (k + 4) * cell, y + (r + 4) * cell, cell, cell);
  line(t('Point your camera at the code'), y + size + 90, 44, 600, '#ffffff');
  line(`${place(s.city)} · ${place(s.gov)}`, y + size + 160, 36, 600, '#cfe3dd');
  g.direction = 'ltr'; line(BRAND, H - 70, 52, 800, '#f4a940');
  c.toBlob(blob => download(`${el.dataset.v}-bookvo.png`, blob, 'image/png'));
};
