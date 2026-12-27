/* المفضلة و"شفتهم قريب" والقايمة الجانبية. المفضلة محفوظة على جهاز العميل (مفيش حساب للعميل). */
const SEEN_KEY = 'miaadak.seen';
const seenIds = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch (e) { return []; } };
const listed = ids => ids.map(id => db.shops.find(s => s.id === id)).filter(s => s && typeOf(s).live && s.approved !== false);

ROUTES.favs = () => {
  const favs = listed(db.favs), recent = listed(seenIds()).filter(s => !db.favs.includes(s.id));
  return `<h2 class="sec">${icon('heart')} ${t('Favourites')}</h2>
  ${favs.length ? `<div class="grid">${favs.map(shopCard).join('')}</div>` : `<div class="card">${t('Tap the heart on any place to keep it here.')} <a href="#/">${t('Find a place')}</a></div>`}
  ${recent.length ? `<h2 class="sec">${t('Recently viewed')}</h2><div class="grid">${recent.map(shopCard).join('')}</div>` : ''}`;
};

function heartBadge() {
  const n = listed(db.favs).length, b = document.querySelector('#favbtn b');
  b.textContent = n || ''; b.hidden = !n;
  $('#favbtn').setAttribute('aria-label', t('Favourites'));
  $('#menubtn').setAttribute('aria-label', t('Menu'));
}

ACT.menu = () => {
  const d = $('#menu'), link = (href, ic, label) => `<a href="${href}" data-act="menu-close">${icon(ic)}<span>${t(label)}</span></a>`;
  const copy = id => `<select data-on="${id}" aria-label="${$('#' + id).getAttribute('aria-label')}">${$('#' + id).innerHTML}</select>`;
  d.innerHTML = `<div class="menu-head"><h2>${t('Menu')}</h2><button data-act="menu-close" aria-label="${t('Close')}">✕</button></div>
  <h4>${t('Yours')}</h4>${link('#/favs', 'heart', 'Favourites')}${link('#/my', 'calendar', 'My bookings')}
  <h4>${t('Preferences')}</h4><div class="menu-picks">${copy('land')}${copy('lang')}</div>
  <h4>${t('Need help?')}</h4><button data-act="menu-feedback">${icon('message')}<span>${t('Send feedback')}</span></button>${link('#/faq', 'message', 'Common questions')}${link('#/quote', 'book', 'Ask for a quote')}${link(guidesUrl(), 'book', 'Guides')}${link('#/trust', 'users', 'Trust and safety')}${link('#/about', 'users', 'About us')}${link('#/terms', 'book', 'Terms of use')}${link('#/privacy', 'lock', 'Privacy policy')}
  <h4>${t('Own a business?')}</h4>${link('#/owner', 'store', 'Sign in or register your place')}`;
  d.querySelectorAll('select').forEach(s => { s.value = $('#' + s.dataset.on).value; s.addEventListener('change', () => d.close()); });
  d.showModal();
};
ACT['menu-close'] = () => $('#menu').close();
ACT['menu-feedback'] = () => { $('#menu').close(); $('#feedback').click(); };

const drawPage = render;
render = keepScroll => {
  const [, page, arg] = location.hash.split('/');
  if (page === 'shop' && arg) { try { localStorage.setItem(SEEN_KEY, JSON.stringify([arg, ...seenIds().filter(x => x !== arg)].slice(0, 8))); } catch (e) { /* التخزين مقفول */ } }
  drawPage(keepScroll);
  heartBadge();
};
$('#menu').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#favbtn').insertAdjacentHTML('afterbegin', icon('heart'));
$('#menubtn').innerHTML = icon('menu');
