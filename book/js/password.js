/* زرار العين: يظهر أو يخفي كلمة السر (والرقم السري في النسخة التجريبية) */
(() => {
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 4l16 16"/></svg>';
  const add = () => document.querySelectorAll('input[type=password]:not([data-eye])').forEach(input => {
    input.dataset.eye = '1';
    const box = document.createElement('span'), b = document.createElement('button');
    box.className = 'pass'; b.type = 'button'; b.className = 'eye'; b.innerHTML = EYE;
    b.setAttribute('aria-label', t('Show password')); b.setAttribute('aria-pressed', 'false');
    input.before(box); box.append(input, b);
    b.addEventListener('click', e => {
      e.preventDefault();
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', String(show)); input.focus();
    });
  });
  new MutationObserver(add).observe(document.body, { childList: true, subtree: true });
})();
