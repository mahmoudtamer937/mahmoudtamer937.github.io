import type { Text } from './i18n';

export type CategoryId = 'flights' | 'hotels' | 'trips' | 'dining' | 'barber' | 'cars' | 'events' | 'sports' | 'more';
export type FieldDef = { id: string; label: Text; type: 'text' | 'date' | 'time' | 'number' | 'select'; options?: Text[]; placeholder?: Text; optional?: boolean };
export type Category = { id: CategoryId; title: Text; tagline: Text; leather: string; fields: FieldDef[]; unit: Text; qtyField?: string; nights?: [string, string] };
export type Item = { id: string; cat: CategoryId; title: Text; place: Text; blurb: Text; price: number; rating: number; offer?: number; includes: Text[] };

const city: Text[] = [['Cairo', 'القاهرة'], ['Alexandria', 'الإسكندرية'], ['Aswan', 'أسوان'], ['Hurghada', 'الغردقة'], ['Siwa', 'سيوة']];
const cityField = (id: string, label: Text): FieldDef => ({ id, label, type: 'select', options: city });
const dateF = (id: string, label: Text): FieldDef => ({ id, label, type: 'date' });
const num = (id: string, label: Text): FieldDef => ({ id, label, type: 'number' });
const pick = (id: string, label: Text, options: Text[]): FieldDef => ({ id, label, type: 'select', options });
const timeF: FieldDef = { id: 'time', label: ['Time', 'الساعة'], type: 'time' };

export const CATEGORIES: Category[] = [
  { id: 'flights', title: ['Flights', 'طيران'], tagline: ['Routes above the clouds', 'رحلات فوق السحاب'], leather: '#1F2E44', unit: ['per traveller', 'للمسافر'], qtyField: 'pax',
    fields: [cityField('from', ['From', 'من']), cityField('to', ['To', 'إلى']), dateF('start', ['Departure', 'الذهاب']), dateF('end', ['Return', 'العودة']), num('pax', ['Travellers', 'المسافرين']), pick('class', ['Cabin', 'الدرجة'], [['Economy', 'اقتصادية'], ['Business', 'رجال أعمال']])] },
  { id: 'hotels', title: ['Hotels', 'فنادق'], tagline: ['Rooms with a story', 'غرف ليها حكاية'], leather: '#243B2E', unit: ['per night', 'لليلة'], nights: ['start', 'end'],
    fields: [cityField('city', ['City', 'المدينة']), dateF('start', ['Check-in', 'الوصول']), dateF('end', ['Check-out', 'المغادرة']), num('guests', ['Guests', 'النزلاء']), pick('room', ['Room', 'الغرفة'], [['Double', 'مزدوجة'], ['Twin', 'سريرين'], ['Suite', 'جناح']])] },
  { id: 'trips', title: ['Trips', 'رحلات'], tagline: ['Deserts, peaks and palms', 'صحرا وجبال ونخل'], leather: '#6B2A2A', unit: ['per traveller', 'للفرد'], qtyField: 'pax',
    fields: [cityField('city', ['Destination', 'الوجهة']), dateF('start', ['Date', 'التاريخ']), num('pax', ['Travellers', 'الأفراد']), pick('len', ['Length', 'المدة'], [['Day trip', 'يوم واحد'], ['Weekend', 'ويك إند'], ['A week', 'أسبوع']])] },
  { id: 'dining', title: ['Dining', 'مطاعم'], tagline: ['A table worth remembering', 'ترابيزة تفتكرها'], leather: '#3A2416', unit: ['per guest, set menu', 'للفرد، منيو محدد'], qtyField: 'pax',
    fields: [cityField('city', ['City', 'المدينة']), dateF('start', ['Date', 'التاريخ']), timeF, num('pax', ['Party size', 'عدد الأفراد']), pick('seat', ['Seating', 'المكان'], [['Indoors', 'داخلي'], ['Terrace', 'تراس']])] },
  { id: 'barber', title: ['Barber & Beauty', 'حلاقة وتجميل'], tagline: ['The quiet ritual', 'وقتك لنفسك'], leather: '#7A4A22', unit: ['per visit', 'للزيارة'],
    fields: [cityField('city', ['City', 'المدينة']), pick('service', ['Service', 'الخدمة'], [['Haircut', 'قص شعر'], ['Hot-towel shave', 'حلاقة دقن'], ['Full grooming', 'عناية كاملة']]), dateF('start', ['Date', 'التاريخ']), timeF] },
  { id: 'cars', title: ['Car Rentals', 'تأجير عربيات'], tagline: ['The open road', 'الطريق المفتوح'], leather: '#2B2A28', unit: ['per day', 'لليوم'], nights: ['start', 'end'],
    fields: [cityField('city', ['Pick-up city', 'مدينة الاستلام']), dateF('start', ['Pick-up', 'الاستلام']), dateF('end', ['Return', 'التسليم']), pick('size', ['Car class', 'فئة العربية'], [['Sedan', 'سيدان'], ['4×4', 'دفع رباعي'], ['Classic', 'كلاسيك']]), num('age', ['Driver age', 'سن السواق'])] },
  { id: 'events', title: ['Events', 'حفلات وفعاليات'], tagline: ['Curtain up', 'الستارة بترتفع'], leather: '#55233A', unit: ['per ticket', 'للتذكرة'], qtyField: 'pax',
    fields: [cityField('city', ['City', 'المدينة']), dateF('start', ['Date', 'التاريخ']), pick('kind', ['Kind', 'النوع'], [['Concert', 'حفلة'], ['Theatre', 'مسرح'], ['Exhibition', 'معرض']]), num('pax', ['Tickets', 'التذاكر'])] },
  { id: 'sports', title: ['Sports', 'رياضة'], tagline: ['Courts, pitches and reefs', 'ملاعب وبحر'], leather: '#1E4A33', unit: ['per session', 'للجلسة'],
    fields: [cityField('city', ['City', 'المدينة']), pick('kind', ['Activity', 'النشاط'], [['Padel', 'بادل'], ['Football pitch', 'ملعب كورة'], ['Diving', 'غطس']]), dateF('start', ['Date', 'التاريخ']), timeF, num('players', ['Players', 'اللاعبين'])] },
  { id: 'more', title: ['More Services', 'خدمات تانية'], tagline: ['Everything else', 'أي حاجة تانية'], leather: '#8B7552', unit: ['per appointment', 'للميعاد'],
    fields: [cityField('city', ['City', 'المدينة']), pick('service', ['Service', 'الخدمة'], [['Clinic visit', 'عيادة'], ['Home cleaning', 'تنضيف البيت'], ['Photography', 'تصوير']]), dateF('start', ['Date', 'التاريخ']), timeF, { id: 'notes', label: ['Notes', 'ملاحظات'], type: 'text', optional: true }] },
];

const inc = (...list: Text[]) => list;
const flex: Text = ['Free changes (sample term)', 'تعديل مجاني (شرط تجريبي)'];
const row = (cat: CategoryId, n: number, title: Text, place: Text, blurb: Text, price: number, rating: number, includes: Text[], offer?: number): Item => ({ id: `${cat}-${n}`, cat, title, place, blurb, price, rating, includes, offer });

/** Invented listings for demonstration only. */
export const ITEMS: Item[] = [
  row('flights', 1, ['The Morning Courier', 'ساعي الصباح'], ['Direct · 1h 05m', 'مباشر · ساعة و٥ دقايق'], ['An early departure with the city still asleep below.', 'طيران بدري والمدينة لسه نايمة.'], 2400, 4.7, inc(['Cabin bag', 'شنطة يد'], flex)),
  row('flights', 2, ['The Golden Hour', 'ساعة الغروب'], ['Direct · 1h 10m', 'مباشر · ساعة و١٠ دقايق'], ['Arrive as the light turns amber.', 'توصل والنور دهبي.'], 2950, 4.9, inc(['23 kg bag', 'شنطة ٢٣ كيلو'], ['Seat choice', 'اختيار الكرسي']), 10),
  row('flights', 3, ['The Night Mail', 'بريد الليل'], ['1 stop · 3h 20m', 'توقف واحد · ٣ ساعات'], ['The thriftiest page in the timetable.', 'أوفر رحلة في الجدول.'], 1650, 4.2, inc(['Cabin bag', 'شنطة يد'])),
  row('hotels', 1, ['The Walnut House', 'بيت الجوز'], ['Garden City, Cairo', 'جاردن سيتي، القاهرة'], ['Twelve rooms, a reading salon and a Nile-facing terrace.', '١٢ أوضة، صالون قراية، وتراس على النيل.'], 3800, 4.8, inc(['Breakfast', 'فطار'], ['Library lounge', 'صالة المكتبة'], flex), 15),
  row('hotels', 2, ['Cataract Pages', 'صفحات الشلال'], ['Corniche, Aswan', 'كورنيش أسوان'], ['Shutters, ceiling fans and feluccas at the door.', 'شيش ومراوح سقف وفلوكة على الباب.'], 4500, 4.9, inc(['Breakfast', 'فطار'], ['Felucca hour', 'ساعة فلوكة'])),
  row('hotels', 3, ['The Harbour Room', 'أوضة المينا'], ['Eastern Harbour, Alexandria', 'المينا الشرقية، إسكندرية'], ['A small hotel with sea air in every corridor.', 'فندق صغير وهوا البحر في كل ممر.'], 2100, 4.4, inc(['Breakfast', 'فطار'])),
  row('trips', 1, ['Siwa, Salt and Stars', 'سيوة: ملح ونجوم'], ['Siwa Oasis · 3 days', 'واحة سيوة · ٣ أيام'], ['Salt lakes by day, a desert camp by night.', 'بحيرات ملح بالنهار ومخيم بالليل.'], 5200, 4.9, inc(['Camp', 'مخيم'], ['4×4 transfers', 'انتقالات دفع رباعي'], ['Guide', 'مرشد']), 10),
  row('trips', 2, ['Sinai at First Light', 'سينا مع أول نور'], ['St Catherine · 2 days', 'سانت كاترين · يومين'], ['A night climb and a sunrise worth the legs.', 'طلوع بالليل وشروق يستاهل.'], 3100, 4.7, inc(['Guide', 'مرشد'], ['Lodge', 'استراحة'])),
  row('trips', 3, ['Old Cairo on Foot', 'القاهرة القديمة على رجليك'], ['Historic Cairo · half day', 'القاهرة التاريخية · نص يوم'], ['Courtyards, coppersmiths and a rooftop tea.', 'أحواش ونحاسين وشاي على السطح.'], 650, 4.8, inc(['Guide', 'مرشد'], ['Tea', 'شاي'])),
  row('dining', 1, ['The Copper Cloche', 'الغطا النحاس'], ['Zamalek, Cairo', 'الزمالك، القاهرة'], ['A five-course Egyptian table, served slowly.', 'خمس أطباق مصرية على مهلها.'], 900, 4.8, inc(['Set menu', 'منيو محدد'], ['Terrace on request', 'تراس عند الطلب'])),
  row('dining', 2, ['Salt & Ledger', 'ملح ودفتر'], ['Anfushi, Alexandria', 'الأنفوشي، إسكندرية'], ['The day’s catch, written on a chalk page.', 'صيد اليوم مكتوب على السبورة.'], 650, 4.6, inc(['Set menu', 'منيو محدد']), 20),
  row('dining', 3, ['The Date Palm Table', 'سفرة النخلة'], ['Shali, Siwa', 'شالي، سيوة'], ['Clay oven bread under open sky.', 'عيش فرن طين تحت السما.'], 420, 4.5, inc(['Set menu', 'منيو محدد'])),
  row('barber', 1, ['The Brass Chair', 'الكرسي النحاس'], ['Heliopolis, Cairo', 'مصر الجديدة'], ['Classic cuts and hot towels, by appointment.', 'قصات كلاسيك وفوط سخنة بميعاد.'], 250, 4.9, inc(['Consultation', 'استشارة'], ['Hot towel', 'فوطة سخنة']), 15),
  row('barber', 2, ['Atelier Jasmine', 'أتيليه ياسمين'], ['Maadi, Cairo', 'المعادي'], ['Hair and skin in a calm courtyard studio.', 'شعر وبشرة في ستوديو هادي.'], 400, 4.7, inc(['Consultation', 'استشارة'])),
  row('barber', 3, ['Strop & Comb', 'موس ومشط'], ['Sporting, Alexandria', 'سبورتنج'], ['Neighbourhood barber with a long memory.', 'حلاق المنطقة اللي فاكر كل زباينه.'], 150, 4.6, inc(['Wash', 'غسيل'])),
  row('cars', 1, ['The Grand Tourer', 'رحّالة الطرق'], ['Classic coupé', 'كوبيه كلاسيك'], ['For the coast road, windows down.', 'لطريق الساحل والشبابيك مفتوحة.'], 3200, 4.7, inc(['Insurance (sample)', 'تأمين (تجريبي)'], ['Unlimited km', 'كيلومترات مفتوحة'])),
  row('cars', 2, ['The Cartographer', 'رسّام الخرايط'], ['4×4', 'دفع رباعي'], ['Built for sand tracks and long horizons.', 'معمولة للرمل والمشاوير الطويلة.'], 2600, 4.8, inc(['Insurance (sample)', 'تأمين (تجريبي)']), 10),
  row('cars', 3, ['The City Clerk', 'موظف المدينة'], ['Compact sedan', 'سيدان صغيرة'], ['Easy to park, light on fuel.', 'سهلة في الركنة وموفرة.'], 1100, 4.3, inc(['Insurance (sample)', 'تأمين (تجريبي)'])),
  row('events', 1, ['Oud Under the Arches', 'عود تحت القباب'], ['Citadel district', 'منطقة القلعة'], ['An evening of strings in a stone courtyard.', 'ليلة وتريات في حوش حجر.'], 350, 4.9, inc(['Reserved seat', 'كرسي محجوز'])),
  row('events', 2, ['The Paper Theatre', 'مسرح الورق'], ['Downtown Cairo', 'وسط البلد'], ['A new play in a very old house.', 'مسرحية جديدة في بيت قديم قوي.'], 280, 4.5, inc(['Reserved seat', 'كرسي محجوز']), 25),
  row('events', 3, ['Maps & Memory', 'خرايط وذكريات'], ['Alexandria', 'الإسكندرية'], ['An exhibition of travel journals.', 'معرض يوميات سفر.'], 120, 4.6, inc(['Entry', 'دخول'])),
  row('sports', 1, ['The Green Court', 'الملعب الأخضر'], ['Padel · New Cairo', 'بادل · التجمع'], ['Floodlit courts, rackets at the desk.', 'ملاعب منورة والمضارب موجودة.'], 400, 4.6, inc(['90 minutes', '٩٠ دقيقة'], ['Rackets', 'مضارب'])),
  row('sports', 2, ['Reef Chapter', 'فصل المرجان'], ['Diving · Hurghada', 'غطس · الغردقة'], ['Two guided dives over quiet coral.', 'غطستين مع مرشد فوق المرجان.'], 1800, 4.9, inc(['Gear', 'المعدات'], ['Instructor', 'مدرب']), 10),
  row('sports', 3, ['The Sunday Pitch', 'ملعب الجمعة'], ['Five-a-side · Giza', 'خماسي · الجيزة'], ['The pitch your group chat argues about.', 'الملعب اللي الجروب بيتخانق عليه.'], 500, 4.3, inc(['60 minutes', '٦٠ دقيقة'])),
  row('more', 1, ['The Family Clinic', 'عيادة العيلة'], ['Dokki, Giza', 'الدقي'], ['A general check-up, on time.', 'كشف عام في ميعاده.'], 300, 4.5, inc(['30 minutes', '٣٠ دقيقة'])),
  row('more', 2, ['Tidy Chapter', 'فصل النضافة'], ['At your address', 'لحد عندك'], ['A careful team for a fresh home.', 'فريق يسيب البيت بيلمع.'], 600, 4.6, inc(['3 hours', '٣ ساعات'], ['Supplies', 'الأدوات'])),
  row('more', 3, ['Studio Daguerre', 'ستوديو الصورة'], ['Zamalek, Cairo', 'الزمالك'], ['Portraits with window light.', 'بورتريهات بنور الشباك.'], 850, 4.8, inc(['1 hour', 'ساعة'], ['10 edited photos', '١٠ صور معدلة'])),
];

export const categoryOf = (id: string) => CATEGORIES.find(c => c.id === id);
export const itemOf = (id: string) => ITEMS.find(i => i.id === id);
export const priceOf = (item: Item) => Math.round(item.price * (1 - (item.offer ?? 0) / 100));
