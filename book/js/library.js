/* بيعلّم على الصفحة الحالية عشان library.css يحط صورتها */
const markPage = () => { document.body.dataset.page = location.hash.split('/')[1] || ''; };
addEventListener('hashchange', markPage);
markPage();

/* الدوسة على أي كتاب بتفتحه (الغلاف وبعده الصفحات)، وقفل النافذة بيقفله. الصفحة نفسها بتتغيّر تحته من غير تأخير. */
const BOOKS = '.cats .groups button, .picker button, .sections a';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastBook = null;

function playBook(book, closing) {
  document.querySelector('.bookopen')?.remove();
  const box = document.createElement('div');
  box.className = 'bookopen';
  box.popover = 'manual';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<div class="book"><div class="page"><b></b></div><div class="sheet"></div><div class="sheet"></div><div class="sheet"></div><div class="lid"></div></div>';
  box.querySelector('b').textContent = book.name;
  const lid = box.querySelector('.lid');
  lid.style.backgroundImage = book.art;
  if (book.icon) lid.append(book.icon.cloneNode(true));
  document.body.append(box);
  box.showPopover?.();
  const ms = closing ? 1000 : 1500;
  const time = { duration: ms, fill: 'both', easing: 'ease-in-out', direction: closing ? 'reverse' : 'normal' };
  const flip = (el, from, to) => el.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(0)', offset: from }, { transform: 'rotateY(-158deg)', offset: to }, { transform: 'rotateY(-158deg)' }], time);
  box.querySelector('.book').animate([{ transform: 'scale(.4) translateY(60px)' }, { transform: 'scale(1) translateY(0)', offset: .22 }, { transform: 'scale(1.08)' }], time);
  flip(lid, .2, .55);
  [...box.querySelectorAll('.sheet')].reverse().forEach((s, i) => flip(s, .42 + i * .1, .7 + i * .1));
  box.animate(closing ? [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .9 }, { opacity: 0 }], time)
    .onfinish = () => box.remove();
  setTimeout(() => box.remove(), ms + 500);
}

addEventListener('click', e => {
  if (e.target.closest('[data-act=close-modal]')) {
    if (lastBook && !calm()) playBook(lastBook, true);
    lastBook = null;
    return;
  }
  const el = e.target.closest(BOOKS);
  if (!el) return;
  const style = el.matches('.sections a') ? getComputedStyle(el.querySelector('svg')) : el.matches('.picker button') ? getComputedStyle(el.querySelector('.ic3d')) : getComputedStyle(el, '::before');
  const art = style.backgroundImage === 'none' ? 'url("img/bk-fun.webp")' : style.backgroundImage;
  const icon = /bk-(beauty|travel|food|events)/.test(art) ? null : el.querySelector('svg')?.cloneNode(true);
  const book = { art, icon, name: el.querySelector('span:last-child')?.textContent || '' };
  lastBook = el.closest('dialog') ? lastBook : book;
  if (!calm()) setTimeout(() => playBook(book)); // بعد ما أي نافذة تتفتح، عشان الكتاب يبقى فوقها
}, true);

/* العنوان بيتكتب كأنه على آلة كاتبة، مرة واحدة في الزيارة */
let typed = false;
function typeHeadline() {
  const h = document.querySelector('.hero h1');
  if (!h || typed || calm() || document.getElementById('splash') || document.getElementById('welcome')) return;
  typed = true;
  const text = h.textContent;
  h.setAttribute('aria-label', text);
  h.style.minHeight = h.offsetHeight + 'px';
  let n = 0;
  h.textContent = '';
  const timer = setInterval(() => { h.textContent = text.slice(0, ++n) || ' '; if (n >= text.length || !h.isConnected) clearInterval(timer); }, 110);
}

/* ختم الشمع بينزل على تذكرة الحجز أول ما تظهر */
function stampTicket() {
  const img = document.querySelector('#app img[data-ticket]');
  if (!img || !img.getAttribute('src') || img.parentElement.classList.contains('stamped')) return;
  const wrap = document.createElement('div');
  wrap.className = 'stamped';
  img.replaceWith(wrap);
  const seal = new Image();
  seal.src = 'brand/seal.webp';
  seal.alt = '';
  seal.className = 'stamp';
  wrap.append(img, seal);
  if (!calm()) seal.animate([{ transform: 'scale(2.6) rotate(-35deg)', opacity: 0 }, { transform: 'scale(.9) rotate(-8deg)', opacity: 1, offset: .7 }, { transform: 'scale(1) rotate(-10deg)', opacity: 1 }], { duration: 650, delay: 500, fill: 'both', easing: 'cubic-bezier(.3,.9,.4,1)' });
}

new MutationObserver(() => { typeHeadline(); stampTicket(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
