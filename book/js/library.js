/* بيعلّم على الصفحة الحالية عشان library.css يحط صورتها */
const markPage = () => { document.body.dataset.page = location.hash.split('/')[1] || ''; };
addEventListener('hashchange', markPage);
markPage();

/* الدوسة على أي كتاب بتفتحه: الغلاف بيتقلب والورق يكبر. الصفحة نفسها بتتغيّر تحته من غير تأخير. */
const BOOKS = '.cats .groups button, .picker button, .sections a';
addEventListener('click', e => {
  const el = e.target.closest(BOOKS);
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const art = el.matches('.sections a') ? getComputedStyle(el.querySelector('svg')) : el.matches('.picker button') ? getComputedStyle(el.querySelector('.ic3d')) : getComputedStyle(el, '::before');
  const icon = el.querySelector('svg'), name = el.querySelector('span:last-child')?.textContent || '';
  const box = document.createElement('div');
  box.className = 'bookopen';
  box.popover = 'manual';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<div class="book"><div class="page"><b></b></div><div class="lid"></div></div>';
  box.querySelector('b').textContent = name;
  const cover = box.querySelector('.lid');
  cover.style.backgroundImage = art.backgroundImage;
  if (icon && art.backgroundImage.includes('bk-') && !/bk-(beauty|travel|food|events)/.test(art.backgroundImage)) cover.append(icon.cloneNode(true));
  setTimeout(() => { // بعد ما أي نافذة تتفتح، عشان الكتاب يبقى فوقها
    document.body.append(box);
    box.showPopover?.();
    const time = { duration: 950, fill: 'forwards', easing: 'ease-in-out' };
    box.querySelector('.book').animate([{ transform: 'scale(.45)' }, { transform: 'scale(1)', offset: .35 }, { transform: 'scale(1.08)' }], time);
    cover.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(0)', offset: .3 }, { transform: 'rotateY(-155deg)' }], time);
    box.animate([{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], time).onfinish = () => box.remove();
    setTimeout(() => box.remove(), 1400);
  });
}, true);
