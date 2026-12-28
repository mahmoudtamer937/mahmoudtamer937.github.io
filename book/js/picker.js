/* الرئيسية: أشهر 7 خدمات برّه، والباقي في نافذة "كل الخدمات" ومعاها بحث */
const POPULAR = ['barber', 'salon', 'clinic', 'dentist', 'pitch', 'carwash', 'restaurant'];
function catButton(k) {
  return `<button data-act="cat" data-id="${k}" style="--c:${GROUP_COLORS[TYPES[k].group]}" class="${view.type === k ? 'on' : ''}" aria-pressed="${view.type === k}"><span class="chip">${icon3d(k)}</span>${t(TYPES[k].label)}</button>`;
}
function catsNav() {
  const live = liveTypes(), list = [...new Set([...POPULAR, ...live])].filter(k => live.includes(k)).slice(0, 7);
  if (view.type && !list.includes(view.type)) list[list.length - 1] = view.type;
  return `<nav class="cats" aria-label="${t('Business type')}"><div>${list.map(catButton).join('')}<button data-act="all-services" class="all"><span>${t('All services')}</span><small>${t('{n} more services', { n: live.length - list.length })}</small><b aria-hidden="true">＋</b></button></div></nav>`;
}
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
