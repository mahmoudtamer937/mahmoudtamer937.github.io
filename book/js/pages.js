/* صفحات الثقة والأسئلة الشائعة وعرض السعر، وزرار واتساب.
   لما يبقى فيه رقم أو إيميل للشغل نكتبهم هنا بس، والزرار والصفحة يظهروهم لوحدهم. */
const CONTACT_INFO = { whatsapp: '', email: '', hours: '' }; // الواتساب بالصيغة الدولية من غير +: 2010xxxxxxxx
(() => {
const cards = (title, parts, end = '') => `<article class="legal"><h1>${title}</h1>${parts.map(([h, p]) => `<div class="card"><h2>${h}</h2><p>${p}</p></div>`).join('')}${end}</article>`;
const isAr = () => lang === 'ar';

ROUTES.trust = () => {
  const c = CONTACT_INFO, contact = [c.whatsapp && `<a href="https://wa.me/${c.whatsapp}" target="_blank" rel="noopener">WhatsApp <bdi dir="ltr">+${c.whatsapp}</bdi></a>`,
    c.email && `<a href="mailto:${c.email}"><bdi>${esc(c.email)}</bdi></a>`, c.hours && esc(c.hours)].filter(Boolean).join('<br>');
  return cards(t('Trust and safety'), isAr() ? [
    ['اتأكد إنك على موقعنا', 'عنواننا: <bdi dir="ltr">mahmoudtamer937.github.io/book</bdi>. أي لينك تاني بنفس الاسم مش إحنا.'],
    ['فلوسك', 'مافيش دفع جوه الموقع. لو مكان طلب عربون، حوّله بس للرقم المكتوب في صفحة المكان وقت الحجز. ومش هنطلب منك رقم كارت ولا كلمة سر في رسالة.'],
    ['الأماكن', 'صاحب المكان بيرفع بيانات تحقق قبل ما مكانه يظهر، ودي مش ضمان لجودة الخدمة. اقرا التقييمات، ولو لقيت حاجة غلط استخدم «بلّغ عن المكان».'],
    ['الأماكن التجريبية', 'أي مكان عليه «تجريبي» ده مثال للعرض، مش مكان حقيقي.'],
    ['كلمنا', contact || 'ابعتلنا من زرار «ابعت ملاحظتك» أسفل الصفحة.']
  ] : [
    ['Check you are on our site', 'Our address is <bdi dir="ltr">mahmoudtamer937.github.io/book</bdi>. Any other link with our name is not us.'],
    ['Your money', 'There is no payment on the site. If a place asks for a deposit, send it only to the number shown on the place page while booking. We will never ask for a card number or password in a message.'],
    ['Places', 'Owners send verification details before their place appears. This does not guarantee the quality of the service. Read reviews, and use "Report this place" if something is wrong.'],
    ['Demo places', 'Any place marked "Demo" is an example, not a real business.'],
    ['Contact us', contact || 'Use "Send feedback" at the bottom of the page.']
  ]);
};

ROUTES.faq = () => cards(t('Common questions'), isAr() ? [
  ['أحجز إزاي؟', 'اختار المكان، وبعدين الخدمة والميعاد، واكتب اسمك ورقمك. من غير تسجيل.'],
  ['ألغي أو أغيّر الميعاد إزاي؟', 'من «حجوزاتي». تغيير الميعاد متاح للحجوزات اللي بمواعيد. لو مش هتقدر تروح، الغي بدري عشان غيرك يستفيد.'],
  ['لازم أدفع عربون؟', 'بعض الأماكن بتطلبه. ولو رقمك ماحضرش ميعادين خلال ٦ شهور، هيتطلب منك عربون في الحجوزات الجديدة.'],
  ['العربون بيرجع؟', 'العربون بيروح للمكان مباشرة، ورجوعه حسب سياسة المكان. اسأله قبل ما تحوّل.'],
  ['حجوزاتي راحت فين؟', 'حجوزاتك محفوظة على جهازك ومتصفحك. لو مسحت بيانات المتصفح أو غيّرت الجهاز مش هتظهر، فخلّي معاك كود الحجز.'],
  ['أقيّم إزاي؟', 'بعد الزيارة، من «حجوزاتي». تقييم واحد لكل حجز.'],
  ['أضيف مكاني إزاي؟', 'من «لصاحب النشاط»: اعمل حساب واكتب بيانات مكانك. التسجيل مجاني.']
] : [
  ['How do I book?', 'Pick a place, then the service and time, and enter your name and number. No sign-up.'],
  ['How do I cancel or change the time?', 'From "My bookings". Changing is available for time-slot bookings. If you cannot go, cancel early so someone else can.'],
  ['Do I have to pay a deposit?', 'Some places ask for one. A number that misses two appointments within 6 months is asked for a deposit on new bookings.'],
  ['Is the deposit refunded?', "The deposit goes straight to the place, and refunds follow its policy. Ask before you send it."],
  ['Where did my bookings go?', 'They are saved on your device and browser. If you clear browser data or change devices they will not show, so keep your booking code.'],
  ['How do I rate a place?', 'After the visit, from "My bookings". One review per booking.'],
  ['How do I add my place?', 'From "Own a business?": create an account and enter your place details. Registration is free.']
]);

ROUTES.quote = () => `<article class="legal"><h1>${t('Ask for a quote')}</h1><div class="card"><p>${isAr()
  ? 'للفنادق والرحلات والقاعات اللي سعرها بيختلف حسب طلبك. الخدمة دي لسه مش بتستقبل طلبات. دلوقتي افتح صفحة المكان واحجز أو اتصل بيه.'
  : 'For hotels, trips and halls where the price depends on what you need. This service does not take requests yet. For now, open the place page to book or call it.'}</p><a class="btn acc" href="#/">${t('Find a place')}</a></div></article>`;

/* لينك الدلائل بيروح لنسخة لغة الموقع. لغة جديدة = فولدر guides/<lang>/ ونضيفها هنا */
const guidesUrl = () => (lang === 'en' ? 'guides/en/' : 'guides/');
window.guidesUrl = guidesUrl;
const drawBefore = render;
render = keepScroll => { drawBefore(keepScroll); document.querySelectorAll('.foot a[href^="guides/"]').forEach(a => a.setAttribute('href', guidesUrl())); };
if (CONTACT_INFO.whatsapp) document.body.insertAdjacentHTML('beforeend', `<a id="wa" href="https://wa.me/${CONTACT_INFO.whatsapp}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('message')}</a>`);
})();
