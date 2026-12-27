/* سياسة الخصوصية وشروط الاستخدام. لازم يفضلوا مطابقين للي الموقع بيعمله فعلاً.
   CONTACT: رقم أو إيميل التواصل الرسمي (فاضي لحد ما يتحدد). */
(() => {
  const CONTACT = '', UPDATED = '2026-12-27';
  const ar = {
    privacy: ['سياسة الخصوصية', [
      ['بنجمع إيه', ['العميل: الاسم، رقم الموبايل، تفاصيل الحجز، العنوان للخدمات المنزلية، أي ملاحظة تكتبها، ورقم التحويل لو دفعت تحويل.', 'صاحب المكان: الإيميل وكلمة المرور (محفوظة مشفرة)، بيانات المكان وموقعه، وبيانات شغله زي الحجوزات والحسابات والمخزون.', 'التقييم: عدد النجوم وكلامك، وبيظهر باسمك الأول بس.', 'قايمة الانتظار: اسمك ورقمك واليوم اللي عايزه، ويشوفهم المكان بس. ولو بعت ملاحظة: كلامك ووسيلة التواصل لو كتبتها، ويشوفها مدير الموقع.', 'بنعد زيارات صفحة كل مكان كرقم بس، من غير ما نعرف مين اللي زار.', 'للتحقق من صاحب المكان: اسمه الكامل ورقم موبايله ورقمه القومي وصورة البطاقة وش وضهر. محفوظين في مكان خاص، ومايشوفهمش غير صاحبهم ومدير الموقع، وتقدر تطلب مسحهم.', 'لو بلّغت عن مكان: سبب البلاغ وكلامك بيشوفهم مدير الموقع بس، من غير اسمك أو رقمك.']],
      ['بنستخدمها في إيه', ['تنفيذ الحجز والتذكير بيه، وتشغيل لوحة صاحب المكان، ومنع الحجوزات الوهمية، وحساب مرات الغياب لكل رقم موبايل.', 'مابنبيعش بياناتك، ومابنستخدمهاش في إعلانات.']],
      ['مين بيشوفها', ['المكان اللي حجزت عنده بيشوف بيانات حجزك.', 'مدير الموقع يقدر يشوف بيانات الأماكن والتقييمات للمراجعة.', 'العملاء التانيين بيشوفوا المواعيد المشغولة بس، من غير أسماء ولا أرقام.']],
      ['محفوظة فين', ['على خوادم Supabase، وممكن تكون خارج مصر. وفيه نسخة من حجوزاتك ومفضلتك على جهازك.', 'الموقع مستضاف على GitHub Pages، والخطوط من Google Fonts، والخريطة من OpenStreetMap. الخدمات دي بتشوف بيانات اتصال تقنية زي عنوان IP.', 'لو ضغطت على واتساب أو خرائط جوجل، بيسري عليك سياسة الخدمة دي.', 'موقعك الجغرافي بنستخدمه على جهازك لترتيب الأقرب، ومابنحفظوش.']],
      ['حقوقك', ['تقدر تطلب تشوف بياناتك أو تصححها أو تمسحها.', 'بنحتفظ بالبيانات طول ما الحساب أو المكان شغال، وبنمسحها لما تطلب، إلا لو القانون ألزمنا نحتفظ بيها.']]]],
    terms: ['شروط الاستخدام', [
      ['إحنا إيه', ['Bookvo منصة بتوصّل العميل بالمكان وبتنظم الحجز. الخدمة نفسها بيقدمها المكان، وهو المسؤول عن جودتها وأسعارها ومواعيدها والتزامه بالقوانين والتراخيص.']],
      ['العميل', ['اكتب اسمك ورقمك الحقيقيين.', 'لو مش هتقدر تيجي، الغي الحجز.', 'أقصى حاجة 3 حجوزات مفتوحة بنفس الرقم في المكان الواحد.']],
      ['صاحب المكان', ['بيانات مكانك وأسعارك لازم تكون صحيحة ومحدثة.', 'بيانات عملائك تستخدمها للحجز والتواصل بخصوص خدمتك بس، ومتشاركهاش مع حد.', 'ارفع صور مكانك وشغلك اللي من حقك تنشرها بس، ومن غير صور لأشخاص من غير موافقتهم.', 'المكان بيظهر أول ما بيانات التحقق تكتمل، ومن حقنا نوقفه لو خالف الشروط أو البيانات طلعت غلط.']],
      ['العربون والغياب', ['المكان ممكن يطلب عربون لتأكيد الحجز، وبيتحوّل له مباشرة، واسترجاعه حسب سياسته.', 'الرقم اللي مايحضرش مرتين في 6 شهور بيتطلب منه عربون في أي حجز جديد.']],
      ['الدفع', ['حالياً مفيش دفع من خلال المنصة. أي تحويل بيروح للمكان مباشرة، والاسترجاع والنزاعات بينك وبينه.']],
      ['التقييمات', ['التقييم لمن زار المكان فعلاً، ومرة واحدة لكل حجز.', 'بنمسح التقييم المسيء أو المزيف.']],
      ['المسؤولية', ['بنحاول الموقع يفضل شغال، لكن مانضمنش إنه مايقعش أو يحصل خطأ.', 'مانتحملش مسؤولية تصرفات المكان أو العميل، في حدود ما يسمح به القانون.']],
      ['تغييرات', ['ممكن نعدل الشروط، وتاريخ آخر تحديث بيتكتب هنا. القانون المطبق هو القانون المصري.']]]]
  };
  const en = {
    privacy: ['Privacy policy', [
      ['What we collect', ['Clients: name, mobile number, booking details, address for home services, any note you write, and the transfer reference if you pay by transfer.', 'Owners: email and password (stored hashed), place details and location, and business records such as bookings, accounts and stock.', 'Reviews: stars and text, shown with your first name only.', 'Waiting list: your name, number and the day, seen only by the place. Feedback: your note and contact if you give one, seen by the site manager.', 'We count visits to each place page as a number only, without knowing who visited.', 'To verify a business owner: full name, mobile number, national ID number and photos of both sides of the ID card. Kept privately, seen only by the owner and the site manager, and deleted on request.', 'If you report a place, the reason and your note are seen only by the site manager, without your name or number.']],
      ['What we use it for', ['Making and reminding about bookings, running the owner dashboard, preventing fake bookings, and counting missed appointments per mobile number.', 'We do not sell your data or use it for advertising.']],
      ['Who sees it', ['The place you booked sees your booking details.', 'The site manager can see place details and reviews for moderation.', 'Other clients only see which times are taken, without names or numbers.']],
      ['Where it is kept', ['On Supabase servers, which may be outside Egypt. A copy of your bookings and favourites stays on your device.', 'The site is hosted on GitHub Pages, fonts come from Google Fonts and the map from OpenStreetMap. These services see technical data such as your IP address.', 'If you open WhatsApp or Google Maps, their policies apply.', 'Your location is used on your device to sort by distance and is not stored.']],
      ['Your rights', ['You can ask to see, correct or delete your data.', 'We keep data while the account or place is active and delete it on request, unless the law requires us to keep it.']]]],
    terms: ['Terms of use', [
      ['What we are', ['Bookvo connects clients with places and organises bookings. The service itself is provided by the place, which is responsible for its quality, prices, times, laws and licences.']],
      ['Clients', ['Use your real name and number.', 'Cancel if you cannot make it.', 'No more than 3 open bookings per number at one place.']],
      ['Owners', ['Keep your details and prices true and up to date.', 'Use client data only for bookings and contact about your service, and do not share it.', 'Upload only photos of your place and work that you have the right to publish, with no people shown without their consent.', 'A place appears once verification details are complete, and we may suspend it if it breaks these terms or the details prove false.']],
      ['Deposits and missed appointments', ['A place may ask for a deposit to confirm a booking. It goes straight to the place, and refunds follow its policy.', 'A number that misses two appointments within 6 months is asked for a deposit on new bookings.']],
      ['Payment', ['There is no payment through the platform yet. Transfers go straight to the place, and refunds and disputes are between you and it.']],
      ['Reviews', ['Only for real visits, once per booking.', 'We remove abusive or fake reviews.']],
      ['Liability', ['We try to keep the site running but cannot promise it will never fail.', 'We are not liable for what a place or a client does, as far as the law allows.']],
      ['Changes', ['We may change these terms, and the date below shows the last update. Egyptian law applies.']]]]
  };
  const page = key => () => {
    const isAr = document.documentElement.lang.startsWith('ar'), [title, parts] = (isAr ? ar : en)[key];
    const contact = CONTACT ? `${isAr ? 'للتواصل' : 'Contact'}: <bdi>${esc(CONTACT)}</bdi>` : (isAr ? 'وسيلة التواصل الرسمية هتتضاف قبل الإطلاق.' : 'An official contact will be added before launch.');
    return `<article class="legal"><h1>${title}</h1><p class="mut">${isAr ? 'آخر تحديث' : 'Last updated'}: ${UPDATED}</p>${parts.map(([h, items]) => `<div class="card"><h2>${h}</h2><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}<p>${contact}</p></article>`;
  };
  ROUTES.privacy = page('privacy');
  ROUTES.terms = page('terms');

  /* سطر الموافقة تحت فورمات الحجز والتسجيل */
  const app = document.querySelector('#app');
  new MutationObserver(() => app.querySelectorAll('form[data-form=book],form[data-form=other],form[data-form=register],form[data-form=signup]').forEach(f => {
    if (f.querySelector('.consent')) return;
    f.insertAdjacentHTML('beforeend', `<p class="mut consent">${t('By continuing you agree to the')} <a href="#/terms">${t('Terms of use')}</a> ${t('and the')} <a href="#/privacy">${t('Privacy policy')}</a></p>`);
  })).observe(app, { childList: true, subtree: true });
})();
