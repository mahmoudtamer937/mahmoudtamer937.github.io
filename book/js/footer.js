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
  const parts = isAr ? [['إحنا مين', 'Bookvo منصة حجز أونلاين بتجمع أصحاب الخدمات وعملاءهم في مكان واحد: عيادات، صالونات، ملاعب، مطاعم، فنادق، صنايعية وغيرهم.'],
    ['بنعمل إيه للعميل', 'تدوّر على المكان اللي يناسبك، تشوف خدماته وأسعاره وتقييماته، تختار ميعادك وتحجز من موبايلك من غير مكالمات ولا انتظار، وإحنا نفكرك قبلها.'],
    ['بنعمل إيه لصاحب النشاط', 'صفحة حجز باسمه، وتنظيم للمواعيد والحسابات والمخزون، وأدوات تسويق تساعده يرجّع عملاءه ويوصل لعملاء جداد.'],
    ['هدفنا', 'إن حجز أي خدمة يبقى سهل وسريع لأي حد، في أي مكان.']]
    : [['Who we are', 'Bookvo is an online booking platform that brings service providers and their clients together: clinics, salons, pitches, restaurants, hotels, home services and more.'],
    ['What we do for clients', "Find the place that suits you, check its services, prices and reviews, pick a time and book from your phone, with no calls and no waiting. We'll remind you too."],
    ['What we do for businesses', 'Your own booking page, plus schedule, accounts and stock, and marketing tools to bring clients back and reach new ones.'],
    ['Our goal', 'To make booking any service quick and easy, for anyone, anywhere.']];
  return `<article class="legal"><h1>${t('About us')}</h1>${parts.map(([h, p]) => `<div class="card"><h2>${h}</h2><p>${p}</p></div>`).join('')}</article>`;
};
ACT['flip-lang'] = () => { setLang(lang === 'ar' ? 'en' : 'ar'); applyShell(); if (db) render(true); };
ACT['find-area'] = () => { location.hash = '#/'; setTimeout(() => $('.govs')?.scrollIntoView({ behavior: 'smooth' }), 60); };
