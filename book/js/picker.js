/* الرئيسية: الأقسام الكبيرة بس برّه، والتفاصيل جوه كل قسم */
const GROUP_ART = {
  health: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"/><path d="M8 11.5h2.500l1.200-2 1.800 4 1-2H16"/>',
  beauty: '<path d="M12 3c.6 5 2.2 7 7 8-4.800 1-6.400 3-7 8-.6-5-2.2-7-7-8 4.800-1 6.400-3 7-8z"/>',
  cars: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2"/><circle cx="7.500" cy="14" r=".6"/><circle cx="16.500" cy="14" r=".6"/>',
  home: '<path d="M4 11 12 4l8 7M6 10v10h12V10M10 20v-5h4v5"/>',
  fun: '<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-1.500 4.500h-5L8 11zM12 3v5M21 11l-5 0M17 20l-2.500-4.500M7 20l2.500-4.500M3 11h5"/>',
  travel: '<path d="M10 7V5h4v2M6 7h12v12H6zM9 19v1.500M15 19v1.500M10 10v6M14 10v6"/>',
  events: '<path d="M5 6h14v14H5zM5 10h14M9 4v4M15 4v4M9 14h2M13 14h2M9 17h2"/>',
  food: '<path d="M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21V3c-2.500 1-4 4-4 8h4"/>',
  services: '<path d="M14.500 5a4.500 4.500 0 0 0-5 6L4 16.500 7.500 20l5.500-5.500a4.500 4.500 0 0 0 6-5L16 12l-4-4z"/>'
};
const groupArt = g => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GROUP_ART[g] || GROUP_ART.services}</svg>`;
const liveGroups = () => Object.keys(GROUPS).filter(g => liveTypes().some(k => TYPES[k].group === g));
function catsNav() {
  const current = view.type ? TYPES[view.type].group : group;
  const picked = view.type ? `<button class="picked" data-act="cat" data-id="${view.type}">${t(TYPES[view.type].label)} ✕</button>` : group !== 'all' ? `<button class="picked" data-act="group" data-id="all">${t(GROUPS[group])} ✕</button>` : '';
  return `<nav class="cats" aria-label="${t('Business type')}"><div class="groups">${liveGroups().map(g => `<button data-act="open-group" data-id="${g}" class="${current === g ? 'on' : ''}">${groupArt(g)}<span>${t(GROUPS[g])}</span></button>`).join('')}</div>
    ${picked}<div><button data-act="all-services" class="all"><span>${t('All services')}</span><b aria-hidden="true">＋</b></button></div></nav>`;
}
ACT['open-group'] = el => {
  const g = el.dataset.id;
  modal(`<h2>${t(GROUPS[g])}</h2><div class="picker"><section><div>${liveTypes().filter(k => TYPES[k].group === g).map(k => `<button data-act="pick-service" data-id="${k}">${icon3d(k)}<span>${t(TYPES[k].label)}</span></button>`).join('')}</div></section></div>
    <p><button class="btn line" data-act="whole-group" data-id="${g}">${t('Show all places in this section')}</button></p>`);
};
ACT['whole-group'] = el => {
  closeModal(); group = el.dataset.id; view.type = ''; render(true);
  $('#results').scrollIntoView({ behavior: 'smooth' });
};
/* البحث بيتجاهل الفرق بين الهمزات والتاء المربوطة */
const fold = s => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
ACT['all-services'] = () => {
  const live = liveTypes();
  modal(`<h2>${t('All services')}</h2><input type="search" data-find placeholder="${t('Search for a service')}" aria-label="${t('Search for a service')}">
    <div class="picker">${Object.entries(GROUPS).map(([g, name]) => { const of = live.filter(k => TYPES[k].group === g);
      return !of.length ? '' : `<section><h3>${t(name)}</h3><div>${of.map(k => `<button data-act="pick-service" data-id="${k}">${icon3d(k)}<span>${t(TYPES[k].label)}</span></button>`).join('')}</div></section>`; }).join('')}
    <p class="mut none" hidden>${t('Nothing by that name.')}</p></div>
    <p><button class="btn line" data-act="suggest-service">${t('Missing a service? Suggest it')}</button></p>`);
};
ACT['pick-service'] = el => {
  closeModal(); view.type = el.dataset.id; render(true);
  $('#results').scrollIntoView({ behavior: 'smooth' });
};
/* الاقتراح بيوصل لمدير الموقع مع الملاحظات */
ACT['suggest-service'] = () => {
  const typed = document.querySelector('[data-find]')?.value.trim() || '';
  modal(`<h2>${t('Suggest a service')}</h2><form data-form="suggest">
    <label>${t('Name of the service')}<input name="service" required minlength="3" maxlength="60" value="${esc(typed)}"></label>
    <label>${t('Details (optional)')}<textarea name="body" rows="3" maxlength="400"></textarea></label>
    <label>${t('Phone or email (optional)')}<input name="contact" maxlength="100"></label><button class="btn acc">${t('Send')}</button></form>`);
};
FORM.suggest = async f => {
  const e = f.elements, name = e.service.value.trim();
  if (name.length < 3) return;
  try { await sendFeedback(`💡 ${t('Service suggestion')}: ${name}\n${e.body.value.trim()}`.trim(), e.contact.value.trim()); closeModal(); toast(t('Thanks! We will review it')); }
  catch (err) { toast(t('Could not reach the server, try again')); }
};
document.addEventListener('input', e => {
  if (!e.target.matches('[data-find]')) return;
  const q = fold(e.target.value), box = e.target.parentElement.querySelector('.picker');
  let any = false;
  for (const sec of box.querySelectorAll('section')) {
    const whole = fold(sec.querySelector('h3').textContent).includes(q);
    let shown = 0;
    for (const b of sec.querySelectorAll('button')) { b.hidden = !(whole || fold(b.textContent).includes(q)); shown += !b.hidden; }
    sec.hidden = !shown; any ||= !!shown;
  }
  box.querySelector('.none').hidden = any;
});

/* الأماكن بتظهر بعد ما العميل يختار خدمة أو يبحث أو يختار محافظة، مش أول ما يفتح */
function browsing() { return !!(view.type || view.q.trim() || view.gov || view.sort === 'near' || view.map || group !== 'all'); }
{
  const cards = shopCards;
  shopCards = () => browsing() ? cards() : `<p class="pick-hint">${t('Choose a service above to see the places')}</p>`;
}

/* ---------- صفحة الخدمات: تبويب لكل قسم، وتحته أنشطته بس ---------- */
let serviceTab = '';
ROUTES.services = () => {
  const groups = liveGroups(), on = groups.includes(serviceTab) ? serviceTab : groups[0];
  return `<h1>${t('Places and services')}</h1><div class="svc-tabs">${groups.map(g => `<button data-act="svc-tab" data-id="${g}" class="${g === on ? 'on' : ''}">${t(GROUPS[g])}</button>`).join('')}</div>
    <div class="picker svc-grid"><section><div>${liveTypes().filter(k => TYPES[k].group === on).map(k => `<button data-act="svc-open" data-id="${k}">${icon3d(k)}<span>${t(TYPES[k].label)}</span></button>`).join('')}</div></section></div>${window.offersStrip ? offersStrip() : ''}`;
};
ACT['svc-tab'] = el => { serviceTab = el.dataset.id; render(true); };
ACT['svc-open'] = el => {
  view.type = el.dataset.id; location.hash = '#/';
  setTimeout(() => $('#results')?.scrollIntoView({ behavior: 'smooth' }), 80);
};
