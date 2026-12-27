/* أول فتحة للموقع: اختيار الدولة. بنقترحها من توقيت الجهاز (من غير أي طلب لموقعك)، وبنحفظ الاختيار على الجهاز. */
(() => {
const KEY_ = 'miaadak.country';
const read = () => { try { return localStorage.getItem(KEY_); } catch (e) { return 'EG'; } };
if (read()) return;
const LIST = [['EG', '🇪🇬', 'Egypt'], ['SA', '🇸🇦', 'Saudi Arabia'], ['AE', '🇦🇪', 'UAE'], ['MA', '🇲🇦', 'Morocco'], ['JO', '🇯🇴', 'Jordan'], ['DE', '🇩🇪', 'Germany'], ['US', '🇺🇸', 'United States']];
const ZONES = { 'Africa/Cairo': 'EG', 'Asia/Riyadh': 'SA', 'Asia/Dubai': 'AE', 'Africa/Casablanca': 'MA', 'Asia/Amman': 'JO', 'Europe/Berlin': 'DE', 'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Phoenix': 'US', 'America/Los_Angeles': 'US' };
const guess = ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone];
const d = document.createElement('dialog');
d.id = 'welcome';
function draw() {
  const rows = [...LIST].sort((a, b) => (b[0] === guess) - (a[0] === guess));
  d.innerHTML = `<img src="brand/logo.svg" alt="Bookvo"><h2>${t('Which country are you in?')}</h2>
  <div>${rows.map(([code, flag, name]) => `<button data-code="${code}" class="${code === guess ? 'on' : ''}"><span>${flag}</span><b>${t(name)}</b>${COUNTRIES[code] ? '' : `<small>${t('Soon')}</small>`}</button>`).join('')}</div>
  <button class="alt" data-lang>${t('Switch language')}</button>`;
}
function pick(code) {
  try { localStorage.setItem(KEY_, code); } catch (e) { /* التخزين مقفول */ }
  d.close(); d.remove();
  if (!COUNTRIES[code]) toast(t('We are not open in {name} yet. You will see places in Egypt for now.', { name: t(LIST.find(x => x[0] === code)[2]) }));
}
d.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.code) pick(b.dataset.code);
  else { ACT['flip-lang'](b); draw(); }
});
d.addEventListener('cancel', e => { e.preventDefault(); pick('EG'); });
function show() { draw(); document.body.append(d); d.showModal(); }
new MutationObserver((_, o) => { if (!document.getElementById('splash')) { o.disconnect(); show(); } }).observe(document.body, { childList: true });
})();
