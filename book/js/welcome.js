/* أول فتحة للموقع: الختم وزرار "ادخل مصر"، وتحته "دولة تانية" بتفتح كل الدول. بنحفظ الاختيار على الجهاز. */
(() => {
const KEY_ = 'miaadak.country';
const read = () => { try { return localStorage.getItem(KEY_); } catch (e) { return 'EG'; } };
if (read()) return;
const d = document.createElement('dialog');
d.id = 'welcome';
function draw(code = DEFAULT_COUNTRY) {
  const name = COUNTRIES[code] ? place(COUNTRIES[code].name) : new Intl.DisplayNames([document.documentElement.lang || 'ar'], { type: 'region' }).of(code);
  d.innerHTML = `<div class="mid"><img class="seal" src="brand/seal.webp" alt=""><img class="word" src="brand/word-anim.svg" alt="Bookvo">
  <button class="go">${t('Enter {country}', { country: name })} ${flagOf(code)}</button>
  <label class="other">${t('Another country')}<select aria-label="${t('Country')}">${worldOptions(code)}</select></label></div>
  <button class="alt" data-lang>${t('Switch language')}</button>`;
}
d.addEventListener('change', e => { if (e.target.matches('select')) { draw(e.target.value); d.querySelector('.go').focus(); } });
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
function show() { draw(); document.body.append(d); d.showModal(); d.tabIndex = -1; d.focus(); }
new MutationObserver((_, o) => { if (!document.getElementById('splash')) { o.disconnect(); show(); } }).observe(document.body, { childList: true });
})();
