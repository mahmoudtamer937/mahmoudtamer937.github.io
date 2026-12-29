/* كل ورقة أو ملف يطلع للمكان: اسم المكان فوق، وإنها صادرة من Bookvo تحت. */
const docShop = () => location.hash.startsWith('#/owner') ? me() : null;
const docInfo = s => [t(typeOf(s).label), [s.address && dn(s, s.address), place(s.city), place(s.gov)].filter(Boolean).join('، '), s.phone].filter(Boolean);
const docStamp = () => `${t('Issued by Bookvo')} · ${dayName(now(docShop() || { country: view.country }).date)}`;
const sealArt = new Image(); sealArt.src = 'brand/seal.webp';

/* ---------- الطباعة وحفظ PDF ---------- */
let oldTitle = '';
function docFrame() {
  docUnframe();
  const app = document.querySelector('#app'), s = docShop();
  if (!app) return;
  const head = '<header id="doc-head"><div class="doc-brand"><img src="brand/seal.webp" alt=""><img class="word" src="brand/word.svg" alt="Bookvo"></div>';
  const foot = () => app.insertAdjacentHTML('beforeend', `<footer id="doc-foot"><img src="brand/seal.webp" alt=""><div><img class="word" src="brand/word.svg" alt="Bookvo"><p>${esc(docStamp())}</p><p dir="ltr">${esc(location.host + location.pathname)}</p></div></footer>`);
  if (!s) { app.insertAdjacentHTML('afterbegin', head + '</header>'); foot(); return; }
  const title = document.querySelector('.tabs [aria-current=page], .tabs a.on')?.textContent.trim() || t('Report');
  app.insertAdjacentHTML('afterbegin', `${head}<h1>${esc(dn(s, s.name))}</h1><p>${docInfo(s).map(esc).join(' · ')}</p><p class="doc-title">${esc(title)}</p></header>`);
  foot();
  app.querySelectorAll('h2, h1').forEach(h => { if (!h.closest('#doc-head') && h.textContent.trim() === dn(s, s.name)) h.classList.add('doc-twice'); });
  oldTitle = document.title; document.title = `${dn(s, s.name)} - ${title} - Bookvo`;
}
function docUnframe() {
  document.querySelectorAll('#doc-head, #doc-foot').forEach(x => x.remove());
  if (oldTitle) { document.title = oldTitle; oldTitle = ''; }
}
addEventListener('beforeprint', docFrame);
addEventListener('afterprint', docUnframe);

/* ---------- ملفات Excel و CSV ---------- */
let sheetArt = null;
fetch('brand/xlsx.png').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) sheetArt = { bytes: new Uint8Array(b), w: 260, h: 47 }; }).catch(() => {});
/* بيقرا النص المفصول بفواصل لصفوف (مع علامات التنصيص)، والأرقام بترجع أرقام */
function csvRows(text) {
  const rows = [[]];
  for (const [, quoted, plain, end] of text.replace(/^\ufeff/, '').matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|$)/g)) {
    rows.at(-1).push(quoted !== undefined ? quoted.replace(/""/g, '"') : plain !== '' && Number.isFinite(+plain) ? +plain : plain);
    if (end === '') break;
    if (end !== ',') rows.push([]);
  }
  return rows;
}
{
  const book = workbook;
  workbook = (sheets, rtl) => {
    const s = docShop();
    return book(!s ? sheets : sheets.map(([name, rows]) => {
      const blank = Array(Math.max(0, rows[0].length - 1)).fill('');
      const head = Object.assign([...rows[0]], { bold: true });
      const top = sheetArt ? [Object.assign(['', ...blank], { tall: true })] : [];
      return [name, [...top, [dn(s, s.name), ...blank], [docInfo(s).join(' · ')], [docStamp()], [], head, ...rows.slice(1)]];
    }), rtl, s ? sheetArt : null);
  };
  const save = download;
  download = (name, text, type) => {
    const s = docShop();
    /* ملف CSV نص بس ومايشيلش صورة، فبنطلعه ملف Excel وفوقه اللوجو */
    if (s && name.endsWith('.csv')) {
      const title = document.querySelector('.tabs [aria-current=page], .tabs a.on')?.textContent.trim() || t('Report');
      text = workbook([[title, csvRows(text)]], document.documentElement.dir === 'rtl');
      name = name.replace(/csv$/, 'xlsx'); type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }
    if (s && name.endsWith('.xlsx')) name = `${dn(s, s.name)} - ${name}`.replace(/[\\/:*?"<>|]/g, ' ');
    save(name, text, type);
  };
}

/* ---------- بوستر الباب وصورة الاستوري بنفس الهوية ---------- */
ACT.poster = async el => {
  const s = me(), story = el.dataset.v === 'story', W = story ? 1080 : 1240, H = story ? 1920 : 1754;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  await Promise.all(['700 80px Amiri', '400 40px Amiri'].map(f => document.fonts.load(f, 'احجز Book'))).catch(() => {});
  await sealArt.decode().catch(() => {});
  g.fillStyle = '#f6f1e7'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#b79a6b'; g.lineWidth = 3; g.strokeRect(36, 36, W - 72, H - 72);
  g.textAlign = 'center'; g.direction = LANGS[lang].dir;
  const line = (text, y, size, weight, fill) => { g.fillStyle = fill; let n = size; do { g.font = `${weight} ${n}px Amiri, serif`; n -= 2; } while (g.measureText(text).width > W - 160 && n > 20); g.fillText(text, W / 2, y); };
  const top = story ? 300 : 230;
  line(t(typeOf(s).label), top - 90, 46, 400, '#8a6a2f');
  line(dn(s, s.name), top + 30, 104, 700, '#3a2c20');
  line(t('Book your time from your phone'), top + 140, 54, 400, '#7d6a55');
  const q = qrFor(sourceLink(s, 'poster')), n = q.getModuleCount(), cell = Math.floor((story ? 640 : 700) / (n + 8)), size = cell * (n + 8), x = (W - size) / 2, y = top + 210;
  g.fillStyle = '#ffffff'; g.fillRect(x, y, size, size); g.strokeRect(x, y, size, size);
  g.fillStyle = '#3a2c20';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x + (k + 4) * cell, y + (r + 4) * cell, cell, cell);
  line(t('Point your camera at the code'), y + size + 80, 46, 400, '#3a2c20');
  line(`${place(s.city)} · ${place(s.gov)}`, y + size + 145, 38, 400, '#7d6a55');
  if (sealArt.naturalWidth) g.drawImage(sealArt, W / 2 - 75, H - 265, 150, 150);
  await wordArt.decode().catch(() => {});
  if (wordArt.naturalWidth) g.drawImage(wordArt, W / 2 - 160, H - 108, 320, 55);
  c.toBlob(blob => download(`${el.dataset.v}-bookvo.png`, blob, 'image/png'));
};

/* ---------- تيكت الحجز للعميل ---------- */
const wordArt = new Image(); wordArt.src = 'brand/word.svg';
async function ticketCanvas(id) {
  const b = db.bookings.find(x => x.id === id), s = shopById(b.shopId), W = 1200, H = 680, rtl = LANGS[lang].dir === 'rtl';
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), plain = h => new DOMParser().parseFromString(h, 'text/html').body.textContent;
  await Promise.all(['700 60px Amiri', '400 40px Amiri'].map(f => document.fonts.load(f, 'احجز Book'))).catch(() => {});
  await Promise.all([sealArt.decode(), wordArt.decode()]).catch(() => {});
  g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#d9ccb2'; g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48);
  g.direction = LANGS[lang].dir;
  /* التصميم مرسوم من اليمين للشمال، وفي اللغات التانية بيتقلب */
  const X = x => rtl ? x : W - x;
  const text = (v, x, y, size, weight, fill, max, align = 'start') => { g.textAlign = align; g.fillStyle = fill; let n = size; do { g.font = `${weight} ${n}px Amiri, serif`; n -= 2; } while (g.measureText(v).width > max && n > 18); g.fillText(v, X(x), y); };
  const rule = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(X(x1), y1); g.lineTo(X(x2), y2); g.stroke(); };
  const waiting = b.deposit && !b.depositOk;
  text(dn(s, s.name), 1130, 130, 66, 700, '#3a2c20', 560);
  text(`${t(typeOf(s).label)}  ·  ${t(waiting ? 'Waiting for your deposit to be confirmed' : 'Booked ✓')}`, 1130, 184, 32, 400, waiting ? '#a4522a' : '#8a6a2f', 560);
  const at = x => rtl ? x : W - x;
  if (sealArt.naturalWidth) g.drawImage(sealArt, at(370) - (rtl ? 0 : 92), 70, 92, 92);
  if (wordArt.naturalWidth) g.drawImage(wordArt, at(482) - (rtl ? 0 : 190), 100, 190, 32);
  rule(370, 226, 1130, 226);
  const cell = (label, value, x, y) => { if (!value) return; text(label, x, y, 26, 400, '#a08a68', 230); text(value, x, y + 56, 42, 700, '#3a2c20', 235); };
  cell(t('Date'), dayName(b.date), 1130, 286);
  cell(t('Time'), `${time12(b.start)}${b.start >= 1440 ? ' ' + t('(after midnight)') : ''}`, 850, 286);
  cell(t('Service'), plain(serviceNames(s, b)), 570, 286);
  cell(t('Booked by'), b.name, 1130, 428);
  cell(t(typeOf(s).staffTitle), b.barberId && barberName(s, b.barberId), 850, 428);
  cell(t('Price'), money(b.total, s), 570, 428);
  rule(370, 546, 1130, 546);
  text([s.address && dn(s, s.address), place(s.city), place(s.gov)].filter(Boolean).join('، '), 1130, 606, 30, 400, '#7d6a55', 480);
  text(t('Booking through Bookvo'), 370, 606, 28, 400, '#8a6a2f', 260, 'end');
  g.setLineDash([10, 12]); rule(320, 40, 320, H - 40); g.setLineDash([]);
  text(t('Booking code'), 172, 250, 30, 400, '#a08a68', 250, 'center');
  g.direction = 'ltr'; text(String(b.code), 172, 355, 82, 700, '#3a2c20', 250, 'center'); g.direction = LANGS[lang].dir;
  text(t('Show this ticket when you arrive'), 172, 440, 26, 400, '#7d6a55', 260, 'center');
  return c;
}
const ticketBlob = async id => new Promise(async done => (await ticketCanvas(id)).toBlob(done, 'image/png'));
const ticketName = id => `bookvo-${db.bookings.find(x => x.id === id).code}.png`;
ACT['ticket-save'] = async el => download(ticketName(el.dataset.id), await ticketBlob(el.dataset.id), 'image/png');
ACT['ticket-share'] = async el => {
  const file = new File([await ticketBlob(el.dataset.id)], ticketName(el.dataset.id), { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
  else download(file.name, file, 'image/png');
};
ACT.ticket = el => {
  const id = esc(el.dataset.id);
  modal(`<img class="ticket" data-ticket="${id}" alt="${t('Your booking ticket')}"><div class="row"><button class="btn acc" data-act="ticket-save" data-id="${id}">${t('Save the ticket')}</button><button class="btn line" data-act="ticket-share" data-id="${id}">${t('Share')}</button></div>`);
};
/* أي مكان فيه خانة تيكت بيترسم جواها */
new MutationObserver(() => document.querySelectorAll('img[data-ticket]:not([data-drawn])').forEach(async img => {
  img.dataset.drawn = '1';
  if (db?.bookings.some(x => x.id === img.dataset.ticket)) try { img.src = (await ticketCanvas(img.dataset.ticket)).toDataURL('image/png'); } catch (e) { img.remove(); } /* لو الموقع مفتوح كملف، المتصفح بيمنع تصدير الصورة */
})).observe(document.body, { childList: true, subtree: true });

/* أي رسالة واتساب جاهزة بتطلع من الموقع بيبقى في آخرها توقيعنا */
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href*="wa.me/"]');
  if (!a) return;
  const text = new URL(a.href).searchParams.get('text');
  if (text && !text.includes(t('Booking through Bookvo'))) a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(bookvoSign(text));
}, true);
