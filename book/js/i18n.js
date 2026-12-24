/* الترجمة: النص الإنجليزي هو المفتاح، وكل لغة تانية ملف في js/locales.
   إضافة لغة: انسخ locales/ar.js، ترجم القيم، وضيف الملف في index.html. */
const LANGS = { en: { label: 'English', dir: 'ltr', locale: 'en-GB', dict: {"Shops": "Places", "For shop owners": "For businesses", "Shop": "Business", "Shop name": "Business name", "Shop mobile": "Business mobile", "Register your shop for free": "Register your business for free", "Create shop": "Create business", "Owner sign in": "Business sign in", "Demo shops: 1234": "Demo businesses: 1234", "Shop name or area": "Name, service or area", "Shop not found.": "Business not found.", "No shops here yet.": "Nothing here yet.", "Register the first shop in your area": "Register the first business in your area", "Pay at the shop": "Pay on the spot", "Shop net profit": "Net profit", "Find a shop": "Find a place", "Enter a shop name and a valid mobile number": "Enter a business name and a valid mobile number", "Shop created. Check your prices and team": "Business created. Check your prices and team", "The shop checks the transfer and confirms it when you arrive.": "The business checks the transfer and confirms it.", "Demo version: data is saved on this device only, and the shops shown are made-up examples.": "Demo version: data is saved on this device only, and the businesses shown are made-up examples."}, places: {} } };
const LANG_KEY = 'miaadak.lang';
const readLang = () => { try { return localStorage.getItem(LANG_KEY); } catch (e) { return null; } };
let lang = 'ar';
function initLang() {
  const wanted = new URLSearchParams(location.search).get('lang') || readLang() || 'ar';
  lang = Object.hasOwn(LANGS, wanted) ? wanted : 'en';
}
function setLang(code) {
  if (!Object.hasOwn(LANGS, code)) return;
  lang = code;
  try { localStorage.setItem(LANG_KEY, code); } catch (e) { /* التخزين مقفول: اللغة هتفضل للجلسة دي */ }
}
/* t('Hello {name}', {name}) - لو الترجمة ناقصة بيظهر الإنجليزي */
function t(key, vars) {
  const s = LANGS[lang].dict[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : s;
}
const place = name => LANGS[lang].places[name] ?? name;
