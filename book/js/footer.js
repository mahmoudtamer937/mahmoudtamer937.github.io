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
  const parts = isAr ? [['إحنا مين', 'Bookvo منصة حجز عامة: تلاقي المكان، تختار ميعادك، وتحجز من موبايلك في ثواني.'],
    ['للعميل', 'احجز أي خدمة بسهولة، وإحنا نفكرك بميعادك.'],
    ['لصاحب النشاط', 'كل شغلك في مكان واحد، وعملاءك يوصلولك من أي وقت.']]
    : [['Who we are', 'Bookvo is a booking platform for everyone: find a place, pick a time and book from your phone in seconds.'],
    ['For clients', "Book any service the easy way, and we'll remind you."],
    ['For businesses', 'Your whole business in one place, open to clients any time.']];
  return `<article class="legal"><h1>${t('About us')}</h1>${parts.map(([h, p]) => `<div class="card"><h2>${h}</h2><p>${p}</p></div>`).join('')}</article>`;
};
ACT['flip-lang'] = () => { setLang(lang === 'ar' ? 'en' : 'ar'); applyShell(); render(true); };
ACT['find-area'] = () => { location.hash = '#/'; setTimeout(() => $('.govs')?.scrollIntoView({ behavior: 'smooth' }), 60); };
