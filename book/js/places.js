/* المكان على الخريطة، الأقرب ليا، وزرار "حدد موقعي". الخرايط من OpenStreetMap ومكتبة Leaflet. */
const AREAS = { 'مدينة نصر': [30.056, 31.33], 'مصر الجديدة': [30.09, 31.32], 'المعادي': [29.962, 31.257], 'التجمع الخامس': [30.01, 31.43], 'شبرا': [30.073, 31.246], 'الزمالك': [30.063, 31.22] };
/* الأماكن التجريبية بناخد لها نقطة تقريبية حوالين المنطقة عشان الخريطة تتجرب */
function posOf(s) {
  if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) return [s.lat, s.lng];
  const a = s.demo && AREAS[s.city]; if (!a) return null;
  const h = [...String(s.id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  return [a[0] + (h % 100 - 50) / 8000, a[1] + (Math.floor(h / 100) - 50) / 8000];
}
const mapQuery = s => Number.isFinite(s.lat) ? `${+s.lat},${+s.lng}` : [s.name, s.address, s.city, s.gov, countryOf(s).name].join(' ');
function kmBetween(a, b) {
  const r = x => x * Math.PI / 180, h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const distanceText = s => { const p = view.pos && posOf(s); return p ? ` · ${t('{n} km', { n: kmBetween(view.pos, p).toFixed(1) })}` : ''; };
const locate = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok([+p.coords.latitude.toFixed(6), +p.coords.longitude.toFixed(6)]), no, { enableHighAccuracy: true, timeout: 15000 }) : no());
const cannotLocate = () => toast(t('Could not get your location, allow it in your browser'));

ACT.near = async () => {
  if (view.sort === 'near') { view.sort = 'rating'; view.pos = null; return render(true); }
  try { view.pos = await locate(); view.sort = 'near'; render(true); $('#results').scrollIntoView({ behavior: 'smooth' }); } catch (e) { cannotLocate(); }
};
let leaflet;
function loadMap() {
  return leaflet ||= new Promise((ok, no) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'js/vendor/leaflet.css'; document.head.append(css);
    const js = document.createElement('script'); js.src = 'js/vendor/leaflet.js'; js.onload = () => ok(window.L); js.onerror = no; document.head.append(js);
  });
}
async function drawMap() {
  const box = $('#map'); if (!box || box.dataset.drawn) return;
  box.dataset.drawn = 1;
  const L = await loadMap();
  const map = L.map(box).setView(view.pos || [30.05, 31.28], 11);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  const points = [];
  shownShops().forEach(s => { const p = posOf(s); if (!p) return; points.push(p);
    L.circleMarker(p, { radius: 9, color: '#fff', weight: 2, fillColor: GROUP_COLORS[typeOf(s).group], fillOpacity: 1 }).addTo(map)
      .bindPopup(`<b>${esc(dn(s, s.name))}</b><br>${t(typeOf(s).label)}<br><a href="#/shop/${esc(s.id)}">${t('Book')}</a>`); });
  if (view.pos) { L.circleMarker(view.pos, { radius: 7, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).addTo(map).bindTooltip(t('You are here')); points.push(view.pos); }
  if (points.length) map.fitBounds(points, { padding: [30, 30], maxZoom: 14 });
}
ACT.map = () => { view.map = !view.map; render(true); };
/* بعد كل رسم للرئيسية */
new MutationObserver(() => drawMap().catch(() => toast(t('Could not load the map')))).observe(document.querySelector('#app'), { childList: true, subtree: true });

/* صاحب النشاط: تحديد مكانه */
ACT['set-location'] = async el => {
  try {
    const p = await locate(), form = el.closest('[data-form=register]');
    if (form) { form.elements.lat.value = p[0]; form.elements.lng.value = p[1]; el.textContent = t('Location set'); return; }
    Object.assign(me(), { lat: p[0], lng: p[1] }); done('Saved');
  } catch (e) { cannotLocate(); }
};
ACT['clear-location'] = () => { Object.assign(me(), { lat: null, lng: null }); done('Saved'); };
{
  const before = PAGES.settings;
  PAGES.settings = s => `<div class="card"><h3>${t('Your place on the map')}</h3><p class="mut">${t('Stand inside your place and press the button, so clients can find you and see how far you are.')}</p>
    <div class="row"><button class="btn" data-act="set-location">${icon('nav')} ${t('Use my current location')}</button>${Number.isFinite(s.lat) ? `<a class="btn line" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${mapQuery(s)}">${t('Check on map')}</a><button class="btn line" data-act="clear-location">${t('Remove')}</button>` : ''}</div></div>` + before(s);
}
