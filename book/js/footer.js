/* أسفل الصفحة: المحافظات، صفحة "من إحنا"، وتبديل اللغة */
let allGovs = false;
function govStrip() {
  const govs = Object.keys(viewRegions());
  if (!govs.length) return '';
  return `<section class="govs"><h2>${t('Browse by area')}</h2><div>${(allGovs ? govs : govs.slice(0, 8)).map(g => `<button data-act="gov" data-v="${esc(g)}" class="${view.gov === g ? 'on' : ''}">${esc(place(g))}</button>`).join('')}
    ${govs.length > 8 ? `<button data-act="more-govs">${t(allGovs ? 'Show less' : 'Show more')}</button>` : ''}</div></section>`;
}
ACT.gov = el => { view.gov = view.gov === el.dataset.v ? '' : el.dataset.v; view.city = ''; render(true); $('#results').scrollIntoView({ behavior: 'smooth' }); };
ACT['more-govs'] = () => { allGovs = !allGovs; render(true); };
{ const base = home; home = () => gameStrip() + base() + govStrip(); }

ROUTES.about = () => {
  const isAr = lang === 'ar';
  const parts = isAr ? [['إحنا مين', 'Bookvo منصة حجز مصرية بتبدأ من القاهرة: تختار المكان والخدمة والميعاد من موبايلك، من غير مكالمات ولا طوابير.'],
    ['للعميل', 'من غير تسجيل، ومعاك تذكير قبل ميعادك، وتقييمات من ناس زارت المكان فعلاً.'],
    ['لصاحب المكان', 'صفحة حجز باسمك، ومواعيد وحسابات ومخزون وتسويق في مكان واحد. التسجيل مجاني.']]
    : [['Who we are', 'Bookvo is a booking platform from Egypt, starting in Cairo: pick a place, a service and a time on your phone. No calls, no lines.'],
    ['For clients', 'No sign-up, a nudge before your time, and reviews from people who actually visited.'],
    ['For businesses', 'Your own booking page, plus schedule, accounts, stock and marketing in one spot. Free to sign up.']];
  return `<article class="legal"><h1>${t('About us')}</h1>${parts.map(([h, p]) => `<div class="card"><h2>${h}</h2><p>${p}</p></div>`).join('')}</article>`;
};
ACT['flip-lang'] = () => { setLang(lang === 'ar' ? 'en' : 'ar'); applyShell(); render(true); };
ACT['find-area'] = () => { location.hash = '#/'; setTimeout(() => $('.govs')?.scrollIntoView({ behavior: 'smooth' }), 60); };
