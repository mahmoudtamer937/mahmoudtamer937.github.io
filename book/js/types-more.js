/* أنشطة إضافية، منها طريقتين حجز جداد:
   mode 'daily': إيجار بالليلة/اليوم (فندق، عربية، قاعة). كل خدمة ليها عدد وحدات.
   mode 'seats': ميعاد ثابت بعدد مقاعد (رحلة، كورس، حفلة).
   من غير mode يبقى حجز بالساعة. */
Object.assign(GROUPS, { travel: 'Travel and stays', events: 'Events and courses', food: 'Food and work' });
const unit = (staff, staffTitle, staffMany) => ({ staff, staffTitle, staffMany, accounts: 'Accounts', team: [], resource: true });
const addType = (code, group, icon, label, base, services, extra) => TYPES[code] = { live: true, group, icon, label, ...base, services, ...extra };
const NIGHT = unit('room', 'Room', 'Rooms'), ITEM = unit('item', 'Item', 'Items'), SEAT = unit('seat', 'Seat', 'Seats'), TABLE = { ...unit('table', 'Table', 'Tables'), team: ['Table 1', 'Table 2', 'Table 3', 'Table 4'] };
const { team, accounts, staff, staffTitle, staffMany } = TYPES.clinic;
const DOC = { team, accounts, staff, staffTitle, staffMany };
const pick = k => (({ team, accounts, staff, staffTitle, staffMany }) => ({ team, accounts, staff, staffTitle, staffMany }))(TYPES[k]);
const TECH = pick('plumber'), SPEC = pick('salon'), WORKER = pick('carwash');
/* daily: [الاسم, السعر في اليوم, عدد الوحدات] */
addType('hotel', 'travel', '🏨', 'Hotel', NIGHT, [['Single room', 900, 5], ['Double room', 1400, 8], ['Suite', 3000, 2]], { mode: 'daily' });
addType('chalet', 'travel', '🏖️', 'Chalets and holiday homes', ITEM, [['Two-bedroom chalet', 2000, 3], ['Villa', 5000, 1]], { mode: 'daily' });
addType('carrental', 'travel', '🚗', 'Car rental', ITEM, [['Economy car', 1200, 4], ['SUV', 2500, 2]], { mode: 'daily', note: 'Driving licence number' });
/* seats: [الاسم, سعر الفرد, عدد المقاعد] */
addType('trips', 'travel', '🚌', 'Trips and tours', SEAT, [['Alexandria day trip', 450, 40], ['Ain Sokhna day trip', 600, 30]], { mode: 'seats' });
addType('transfer', 'travel', '🚐', 'Shared rides', SEAT, [['Cairo to Alexandria ride', 180, 14]], { mode: 'seats' });
addType('hall', 'events', '🎉', 'Wedding and event halls', ITEM, [['Hall for one day', 15000, 1]], { mode: 'daily', note: 'Event type and guest count' });
addType('equipment', 'events', '🎛️', 'Equipment rental', ITEM, [['Sound system', 800, 3], ['Camera kit', 600, 2]], { mode: 'daily' });
addType('shows', 'events', '🎭', 'Shows and events', SEAT, [['Show ticket', 200, 100]], { mode: 'seats' });
addType('courses', 'events', '🎓', 'Courses and workshops', SEAT, [['English course session', 150, 20], ['Cooking workshop', 400, 12]], { mode: 'seats' });
addType('restaurant', 'food', '🍽️', 'Restaurant', TABLE, [['Table for 2', 90, 0], ['Table for 4', 120, 0], ['Family table', 150, 0]], { step: 30, note: 'Number of guests' });
addType('coworking', 'food', '💻', 'Coworking and study rooms', { ...unit('desk', 'Desk', 'Desks'), team: ['Desk 1', 'Desk 2', 'Desk 3', 'Desk 4'] }, [['Desk for two hours', 120, 60], ['Desk for four hours', 240, 100]], { step: 30 });
addType('nutrition', 'health', '🥗', 'Nutritionist', DOC, [['Nutrition consultation', 30, 300]]);
addType('therapy', 'health', '🧠', 'Psychologist', DOC, [['Therapy session', 60, 500]]);
addType('optician', 'health', '👓', 'Optician', DOC, [['Eye test', 20, 100]]);
addType('lab', 'health', '🧪', 'Lab and scans', DOC, [['Blood test', 15, 150], ['Scan appointment', 30, 400]]);
addType('tyres', 'cars', '🛞', 'Tyres and batteries', TECH, [['Tyre change', 30, 100], ['Battery replacement', 30, 100]], { note: 'Car model and plate', estimate: true });
addType('painter', 'home', '🎨', 'Painter', TECH, [['Painting quote visit', 60, 100]], { visit: true, estimate: true, note: 'Describe the job' });
addType('carpenter', 'home', '🪚', 'Carpenter', TECH, [['Carpentry visit', 60, 150]], { visit: true, estimate: true, note: 'Describe the job' });
addType('pest', 'home', '🐜', 'Pest control', TECH, [['Home treatment', 90, 350]], { visit: true });
addType('moving', 'home', '📦', 'Furniture moving', WORKER, [['Move inside the city', 240, 1500]], { visit: true, estimate: true, note: 'From where to where' });
addType('laundry', 'home', '🧺', 'Laundry pickup', WORKER, [['Pickup and delivery', 30, 100]], { visit: true, estimate: true });
addType('tailor', 'services', '🧵', 'Tailor', SPEC, [['Measurements visit', 30, 100]]);
addType('driving', 'services', '🚘', 'Driving school', pick('tutor'), [['Driving lesson', 60, 250]]);

/* كل كام يوم نفكّر العميل يرجع */
TYPES.delivery = { live: true, group: 'services', icon: '🛵', label: 'Courier and delivery', staff: 'courier', staffTitle: 'Courier', staffMany: 'Couriers', accounts: 'Courier accounts', team: ['Courier 1', 'Courier 2'],
  services: [['Delivery in the same area', 60, 50], ['Delivery across the city', 90, 90], ['Errand or shopping', 90, 100]], visit: true, estimate: true, needNote: true, addressLabel: 'Pick-up address', note: 'Drop-off address and what you are sending' };
const CYCLES = { barber: 21, salon: 30, makeup: 180, spa: 30, clinic: 90, dentist: 180, physio: 30, vet: 90, carwash: 14, mechanic: 180, ac: 180, cleaning: 14, pest: 90, laundry: 14, pitch: 14, padel: 14, gaming: 14, gym: 14, restaurant: 30, hotel: 180, trips: 60, tyres: 180 };
const cycleOf = shop => CYCLES[shop.type] || 60;
const modeOf = shop => typeOf(shop).mode || 'time';
