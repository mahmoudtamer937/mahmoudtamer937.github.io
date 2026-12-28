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
  if (!app || !s) return;
  const title = document.querySelector('.tabs [aria-current=page], .tabs a.on')?.textContent.trim() || t('Report');
  app.insertAdjacentHTML('afterbegin', `<header id="doc-head"><div class="doc-brand"><img src="brand/seal.webp" alt=""><img class="word" src="brand/word.svg" alt="Bookvo"></div><h1>${esc(dn(s, s.name))}</h1><p>${docInfo(s).map(esc).join(' · ')}</p><p class="doc-title">${esc(title)}</p></header>`);
  app.insertAdjacentHTML('beforeend', `<footer id="doc-foot"><img src="brand/seal.webp" alt=""><div><img class="word" src="brand/word.svg" alt="Bookvo"><p>${esc(docStamp())}</p><p dir="ltr">${esc(location.host + location.pathname)}</p></div></footer>`);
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
{
  const book = workbook;
  workbook = (sheets, rtl) => {
    const s = docShop();
    return book(!s ? sheets : sheets.map(([name, rows]) => {
      const blank = Array(Math.max(0, rows[0].length - 1)).fill('');
      const head = Object.assign([...rows[0]], { bold: true });
      return [name, [[dn(s, s.name), ...blank], [docInfo(s).join(' · ')], [docStamp()], [], head, ...rows.slice(1)]];
    }), rtl);
  };
  const save = download;
  download = (name, text, type) => {
    const s = docShop();
    if (s && name.endsWith('.csv')) {
      const cell = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
      text = '\ufeff' + [dn(s, s.name), docInfo(s).join(' · '), docStamp()].map(cell).join('\r\n') + '\r\n\r\n' + text.replace(/^\ufeff/, '');
      name = `${dn(s, s.name)} - ${name}`.replace(/[\\/:*?"<>|]/g, ' ');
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
  const q = qrFor(shopLink(s.id)), n = q.getModuleCount(), cell = Math.floor((story ? 640 : 700) / (n + 8)), size = cell * (n + 8), x = (W - size) / 2, y = top + 210;
  g.fillStyle = '#ffffff'; g.fillRect(x, y, size, size); g.strokeRect(x, y, size, size);
  g.fillStyle = '#3a2c20';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x + (k + 4) * cell, y + (r + 4) * cell, cell, cell);
  line(t('Point your camera at the code'), y + size + 80, 46, 400, '#3a2c20');
  line(`${place(s.city)} · ${place(s.gov)}`, y + size + 145, 38, 400, '#7d6a55');
  g.drawImage(sealArt, W / 2 - 75, H - 265, 150, 150);
  g.direction = 'ltr'; line(BRAND.toUpperCase().split('').join(' '), H - 70, 42, 700, '#3a2c20');
  c.toBlob(blob => download(`${el.dataset.v}-bookvo.png`, blob, 'image/png'));
};

/* ---------- تيكت الحجز للعميل ---------- */
const wordArt = new Image(); wordArt.src = 'brand/word.svg';
async function ticketCanvas(id) {
  const b = db.bookings.find(x => x.id === id), s = shopById(b.shopId), W = 900, H = 1500;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), plain = h => new DOMParser().parseFromString(h, 'text/html').body.textContent;
  await Promise.all(['700 60px Amiri', '400 40px Amiri'].map(f => document.fonts.load(f, 'احجز Book'))).catch(() => {});
  await Promise.all([sealArt.decode(), wordArt.decode()]).catch(() => {});
  g.fillStyle = '#f6f1e7'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#b79a6b'; g.lineWidth = 3; g.strokeRect(30, 30, W - 60, H - 60);
  g.textAlign = 'center'; g.direction = LANGS[lang].dir;
  const line = (text, y, size, weight, fill) => { g.fillStyle = fill; let n = size; do { g.font = `${weight} ${n}px Amiri, serif`; n -= 2; } while (g.measureText(text).width > W - 140 && n > 20); g.fillText(text, W / 2, y); };
  g.drawImage(sealArt, W / 2 - 70, 62, 140, 140);
  g.drawImage(wordArt, W / 2 - 150, 214, 300, 54);
  const waiting = b.deposit && !b.depositOk;
  line(t(waiting ? 'Waiting for your deposit to be confirmed' : 'Booked ✓'), 350, 44, 700, waiting ? '#a4522a' : '#8a6a2f');
  line(dn(s, s.name), 450, 80, 700, '#3a2c20');
  line(t(typeOf(s).label), 505, 36, 400, '#7d6a55');
  g.fillStyle = '#3a2c20'; g.fillRect(70, 550, W - 140, 290);
  line(dayName(b.date), 635, 56, 700, '#f6f1e7');
  line(`${time12(b.start)}${b.start >= 1440 ? ' ' + t('(after midnight)') : ''}`, 730, 76, 700, '#d9b877');
  line(plain(serviceNames(s, b)), 805, 38, 400, '#f6f1e7');
  const rows = [b.name, b.barberId && barberName(s, b.barberId), money(b.total, s), [s.address && dn(s, s.address), place(s.city), place(s.gov)].filter(Boolean).join('، ')].filter(Boolean);
  rows.forEach((v, i) => line(v, 905 + i * 58, 40, 400, '#3a2c20'));
  /* خط القص زي تيكت حقيقي */
  g.setLineDash([14, 12]); g.beginPath(); g.moveTo(70, 1140); g.lineTo(W - 70, 1140); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#e4dac6'; for (const x of [30, W - 30]) { g.beginPath(); g.arc(x, 1140, 30, 0, 7); g.fill(); }
  line(t('Booking code'), 1210, 36, 400, '#7d6a55');
  g.direction = 'ltr'; line(String(b.code).split('').join(' '), 1315, 100, 700, '#3a2c20'); g.direction = LANGS[lang].dir;
  line(t('Show this ticket when you arrive'), 1385, 36, 400, '#3a2c20');
  line(t('Booking through Bookvo'), 1435, 30, 400, '#8a6a2f');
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
  if (db?.bookings.some(x => x.id === img.dataset.ticket)) img.src = (await ticketCanvas(img.dataset.ticket)).toDataURL('image/png');
})).observe(document.body, { childList: true, subtree: true });
