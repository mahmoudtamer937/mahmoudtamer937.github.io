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
  const art = style.backgroundImage === 'none' ? getComputedStyle(document.documentElement).getPropertyValue('--tome') : style.backgroundImage;
  const icon = el.querySelector('svg')?.cloneNode(true);
  const book = { art, icon, name: el.querySelector('span:last-child')?.textContent || '' };
  lastBook = el.closest('dialog') ? lastBook : book;
  if (!calm()) setTimeout(() => playBook(book)); // بعد ما أي نافذة تتفتح، عشان الكتاب يبقى فوقها
}, true);

/* البحث آلة كاتبة: الخانة هي الورقة، والزراير بتنزل مع كل حرف */
function typerArt() {
  const ink = '#1e2a44', paper = '#f1e6d0', gold = '#a9822f';
  const keys = [[11, 96], [10, 118], [9, 140]].map(([n, y], r) => Array.from({ length: n }, (_, i) =>
    `<g class="key"><circle cx="${170 + (i - (n - 1) / 2) * 23}" cy="${y}" r="9" fill="${paper}" stroke="${ink}" stroke-width="2.5"/><circle cx="${170 + (i - (n - 1) / 2) * 23}" cy="${y}" r="3" fill="${ink}" opacity=".55"/></g>`).join('')).join('');
  return `<svg viewBox="0 0 340 176" aria-hidden="true"><g class="roll"><rect x="30" y="4" width="280" height="22" rx="11" fill="${ink}"/><circle cx="22" cy="15" r="13" fill="${ink}"/><circle cx="318" cy="15" r="13" fill="${ink}"/><path d="M40 10h260" stroke="${paper}" opacity=".25"/></g>
<path d="M62 26h216l14 30H48z" fill="${ink}"/><path d="M118 55 170 30l52 25M140 55l30-25 30 25M160 55l10-25 10 25" stroke="${paper}" stroke-width="1.3" fill="none" opacity=".55"/>
<path d="M48 56h244l34 108q3 10-8 10H22q-11 0-8-10z" fill="${ink}"/><rect x="132" y="62" width="76" height="16" rx="3" fill="none" stroke="${gold}" stroke-width="1.5"/><text x="170" y="74" text-anchor="middle" font-size="11" letter-spacing="3" fill="${gold}" font-family="serif">BOOKVO</text>
${keys}<rect class="key" x="112" y="156" width="116" height="11" rx="5.5" fill="${paper}"/></svg>`;
}
function press() {
  const t = document.querySelector('.typer');
  if (!t || calm()) return;
  const keys = t.querySelectorAll('.key'), k = keys[Math.floor(Math.random() * keys.length)], roll = t.querySelector('.roll');
  k.classList.add('down');
  setTimeout(() => k.classList.remove('down'), 130);
  const q = document.querySelector('.hero input[type=search]')?.value.length || 0;
  roll.style.transform = `translateX(${(q % 12) - 6}px)`;
}
function typewriter() {
  const input = document.querySelector('.hero .filters input[type=search]');
  if (!input || input.parentElement.querySelector('.typer')) return;
  const box = document.createElement('span');
  box.className = 'typer';
  box.innerHTML = typerArt();
  box.addEventListener('click', () => document.querySelector('.hero input[type=search]')?.focus());
  input.after(box);
}
addEventListener('input', e => { if (e.target.matches('.hero input[type=search]')) setTimeout(press, 30); });

/* والورقة بتكتب لوحدها أمثلة للبحث لحد ما تبدأ تكتب */
let demo = 0;
setInterval(() => {
  const input = document.querySelector('.hero .filters input[type=search]');
  if (!input || input.value || document.activeElement === input || calm()) return;
  const ask = input.getAttribute('aria-description') || input.placeholder;
  input.setAttribute('aria-description', ask);
  const words = document.documentElement.lang === 'en' ? [ask, 'barber in Nasr City', 'dentist', 'football pitch'] : [ask, 'حلاق في مدينة نصر', 'دكتور أسنان', 'ملعب خماسي'];
  const all = words.flatMap(w => [...Array.from(w, (_, i) => w.slice(0, i + 1)), ...Array(14).fill(w), '']);
  const next = all[demo++ % all.length];
  if (next !== input.placeholder) { input.placeholder = next; if (next && next.length > 1) press(); }
}, 140);

/* الختم بينزل مرة واحدة على صفحة تأكيد الحجز */
function stampTicket() {
  const seal = document.querySelector('#app img.bigseal:not([data-done])');
  if (!seal) return;
  seal.dataset.done = '1';
  if (!calm()) seal.animate([{ transform: 'scale(2.2) rotate(-25deg)', opacity: 0 }, { transform: 'scale(.93) rotate(-3deg)', opacity: 1, offset: .7 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: 700, delay: 350, fill: 'both', easing: 'cubic-bezier(.3,.9,.4,1)' });
}

new MutationObserver(() => { typewriter(); stampTicket(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
typewriter();
