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
