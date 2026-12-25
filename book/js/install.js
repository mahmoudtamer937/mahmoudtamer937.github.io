/* تثبيت الموقع كتطبيق: أندرويد وكمبيوتر بزرار، وآيفون بالشرح. */
(() => {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return; // متثبت خلاص
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let prompt_ = null;
  const link = document.querySelector('#install');
  const show = () => { if (link) link.hidden = false; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt_ = e; show(); });
  addEventListener('appinstalled', () => { if (link) link.hidden = true; });
  if (ios) show();
  ACT.install = async () => {
    if (prompt_) { prompt_.prompt(); await prompt_.userChoice; prompt_ = null; return; }
    modal(`<h3>${t('Install the app')}</h3><p>${t('Open this page in Safari, tap the Share button, then "Add to Home Screen".')}</p>`);
  };
})();
