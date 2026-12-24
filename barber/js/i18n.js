/* الترجمة: النص الإنجليزي هو المفتاح، وكل لغة تانية ملف في js/locales.
   إضافة لغة: انسخ locales/ar.js، ترجم القيم، وضيف الملف في index.html. */
const LANGS = { en: { label: 'English', dir: 'ltr', locale: 'en-GB', dict: {}, places: {} } };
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
