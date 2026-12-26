/* صور المكان: بتظهر جوه صفحة المكان بس. كارت المكان برّه بيفضل بهوية الموقع،
   ولو المكان مالوش صور بنعرض مكانها رسومات من أدوات شغله. */
const PHOTO_MAX = 6;
let photosReady = true; // false لو القاعدة لسه من غير update-5.sql

/* نقشة "رسومات من الشغل": أيقونة النشاط وقسمه ومعاهم التقويم والساعة */
function coverArt(type, shift = 0) {
  const set = [type, 'g_' + TYPES[type]?.group, 'calendar', 'clock'].filter(k => ICONS[k]);
  const marks = Array.from({ length: 24 }, (_, i) => {
    const row = Math.floor(i / 8), x = (i % 8) * 46 + (row % 2) * 22 - 6, y = row * 52 + 4;
    return `<g transform="rotate(${(i * 37) % 40 - 20} ${x + 14} ${y + 14}) translate(${x} ${y}) scale(1.17)">${ICONS[set[(i + row + shift) % set.length]]}</g>`;
  }).join('');
  return `<svg class="art" viewBox="0 0 350 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#ffd58a" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity=".22">${marks}</g></svg>`;
}

function gallery(s) {
  const list = photosReady ? s.photos || [] : [];
  return `<div class="gallery" aria-label="${t('Photos of the place')}">${list.length
    ? list.map(p => `<button data-act="photo" data-id="${esc(s.id)}" data-v="${esc(p.id)}"><img src="${esc(p.url)}" alt="${t('Photo of the place')}" loading="lazy"></button>`).join('')
    : [0, 1, 2].map(i => `<span class="ph">${coverArt(s.type, i)}${icon3d(i === 1 ? s.type : i ? 'calendar' : 'g_' + typeOf(s).group)}</span>`).join('')}</div>`;
}
ACT.photo = el => {
  const p = shopById(el.dataset.id)?.photos?.find(x => x.id === el.dataset.v);
  if (p) modal(`<img class="big-photo" src="${esc(p.url)}" alt="${t('Photo of the place')}">`);
};
{ // الصور بتتحط تحت كارت اسم المكان
  const base = shopPage;
  shopPage = id => {
    const html = base(id), s = shopById(id), at = html.indexOf('<div class="card', 1);
    return !s || at < 0 ? html : html.slice(0, at) + gallery(s) + html.slice(at);
  };
}

/* تصغير الصورة على الجهاز قبل الحفظ */
async function shrink(file, side, quality) {
  const img = await createImageBitmap(file), k = Math.min(1, side / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL('image/jpeg', quality);
}

/* النسخة التجريبية بتحفظ على الجهاز (cloud.js بيبدل الدالتين دول) */
let addPhoto = async (s, file) => { (s.photos ||= []).push({ id: uid(), url: await shrink(file, 900, .7) }); save(); };
let removePhoto = async (s, id) => { s.photos = s.photos.filter(p => p.id !== id); save(); };

TABS.photos = 'Photos';
PAGES.photos = s => {
  if (!photosReady) return `<div class="card"><p>${t('Photos are not available yet.')}</p></div>`;
  const list = s.photos || [];
  return `<div class="card"><h3>${t('Photos of your place')}</h3>
    <p class="mut">${t('They appear inside your page. Up to {n} photos.', { n: PHOTO_MAX })}</p>
    <div class="thumbs">${list.map(p => `<figure><img src="${esc(p.url)}" alt="${t('Photo of the place')}"><button class="btn bad sm" data-act="del-photo" data-id="${esc(p.id)}">${t('Delete')}</button></figure>`).join('')}</div>
    ${list.length < PHOTO_MAX ? `<label class="btn acc upload">${t('Add photos')}<input type="file" accept="image/*" multiple data-on="photos"></label>` : ''}
    <p><a href="#/shop/${esc(s.id)}">${t('See how clients see your page')}</a></p></div>`;
};
let uploading = false;
document.addEventListener('change', async e => {
  if (e.target.dataset.on !== 'photos' || uploading) return;
  const s = me(), files = [...e.target.files];
  if (!s || !files.length) return;
  uploading = true; toast(t('Uploading…'));
  let failed = 0;
  for (const f of files.slice(0, PHOTO_MAX - (s.photos?.length || 0))) await addPhoto(me(), f).catch(() => failed++);
  uploading = false; render(true);
  toast(t(failed ? 'Some photos could not be added' : 'Saved'));
});
ACT['del-photo'] = async el => {
  if (!confirm(t('Delete this photo?'))) return;
  await removePhoto(me(), el.dataset.id).catch(() => toast(t('Could not reach the server, try again'))); render(true);
};
