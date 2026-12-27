/* أول فتحة للموقع: اختيار الدولة (مصر متحددة، والسهم بيفتح كل الدول)، وبنحفظ الاختيار على الجهاز. */
(() => {
const KEY_ = 'miaadak.country';
const read = () => { try { return localStorage.getItem(KEY_); } catch (e) { return 'EG'; } };
if (read()) return;
const d = document.createElement('dialog');
d.id = 'welcome';
function draw(code = DEFAULT_COUNTRY) {
  d.innerHTML = `<img src="brand/logo.svg" alt="Bookvo"><h2>${t('Which country are you in?')}</h2>
  <select aria-label="${t('Country')}">${worldOptions(code)}</select>
  <button class="go">${t('Continue')}</button>
  <button class="alt" data-lang>${t('Switch language')}</button>`;
}
function pick(code) {
  try { localStorage.setItem(KEY_, code); } catch (e) { /* التخزين مقفول */ }
  d.close(); d.remove();
  if (!COUNTRIES[code]) noPlacesYet(code);
}
d.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const code = d.querySelector('select').value;
  if (b.classList.contains('go')) pick(code);
  else { ACT['flip-lang'](b); draw(code); }
});
d.addEventListener('cancel', e => { e.preventDefault(); pick(DEFAULT_COUNTRY); });
function show() { draw(); document.body.append(d); d.showModal(); }
new MutationObserver((_, o) => { if (!document.getElementById('splash')) { o.disconnect(); show(); } }).observe(document.body, { childList: true });
})();
