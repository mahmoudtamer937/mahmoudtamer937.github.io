/* أنواع الأنشطة. المحرك (مواعيد، حسابات، مخزون) واحد، والفرق في المسميات والخدمات الافتراضية.
   live: true معناها النشاط ظاهر للناس. لإطلاق نشاط جديد غيّرها هنا بس. */
const BRAND = 'Miaadak'; // الاسم في مكان واحد عشان تغييره يبقى سهل
const TYPES = {
  barber: { live: true, label: 'Barber shop', staff: 'barber', staffTitle: 'Barber', staffMany: 'Barbers', accounts: 'Barber accounts',
    hero: 'Book your barber and skip the queue', team: ['Karim', 'Mahmoud', 'Youssef'],
    services: [['Haircut', 30, 80], ['Beard trim', 20, 50], ['Haircut + beard', 45, 120], ['Facial', 30, 100], ['Hair mask', 30, 90]] },
  salon: { live: false, label: 'Beauty salon', staff: 'specialist', staffTitle: 'Specialist', staffMany: 'Specialists', accounts: 'Specialist accounts',
    hero: 'Book your beauty appointment', team: ['Specialist 1'],
    services: [['Blow dry', 45, 150], ['Hair colour', 120, 500], ['Manicure', 40, 120]] },
  carwash: { live: false, label: 'Car wash', staff: 'worker', staffTitle: 'Worker', staffMany: 'Workers', accounts: 'Worker accounts',
    hero: 'Book your car wash and skip the queue', team: ['Worker 1'],
    services: [['Exterior wash', 20, 80], ['Full wash', 45, 150], ['Interior detailing', 120, 500]] }
};
const typeOf = shop => TYPES[shop?.type] || TYPES.barber;
const liveTypes = () => Object.keys(TYPES).filter(k => TYPES[k].live);
/* ترجمة جملة فيها مسمى العامل حسب نوع النشاط */
const ts = (shop, key, vars) => { const x = typeOf(shop); return t(key, { staff: t(x.staff), Staff: t(x.staffTitle), ...vars }); };
