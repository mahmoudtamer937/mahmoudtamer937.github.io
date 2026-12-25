/* الأيقونات المجسمة (مرندرة بـ Blender) وتأثير الضغط على الشاشة. */
const icon3d = name => `<img class="ic3d" src="brand/3d/${name}.webp" alt="" width="64" height="64" decoding="async">`;
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* علامة صح صغيرة وهادية بتترسم مكان الضغطة وتختفي */
  function burst(x, y, host) {
    const box = document.createElement('div');
    box.className = 'tap-fx'; box.setAttribute('aria-hidden', 'true');
    box.style.left = x + 'px'; box.style.top = y + 'px';
    box.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17.5 19 7" pathLength="1"/></svg>';
    host.append(box);
    box.querySelector('path').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
    box.animate([{ opacity: .85 }, { opacity: .85, offset: .6 }, { opacity: 0 }], { duration: 380, fill: 'forwards' });
    setTimeout(() => box.remove(), 390);
  }
  /* الضغطة بتتحسب لما الصباع يترفع من غير ما يسحب، عشان التمرير مايطلعش تأثير */
  let from = null;
  document.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; }, { passive: true });
  document.addEventListener('pointercancel', () => { from = null; });
  document.addEventListener('pointerup', e => {
    if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10 || calm.matches) return;
    from = null;
    burst(e.clientX, e.clientY, e.target.closest('dialog[open]') || document.body);
    const hit = e.target.closest('button, a, label, li');
    if (!hit) return;
    navigator.vibrate?.(8);
    // الأيقونة بتلف لفة كاملة. الضغطة ممكن تعيد رسم الصفحة، فبندور على الأيقونة الجديدة
    const src = hit.querySelector('.ic3d')?.getAttribute('src');
    if (src) setTimeout(() => document.querySelectorAll(`img[src="${src}"]`).forEach(img => img.animate(
      [{ transform: 'perspective(300px) rotateY(0) scale(1)' }, { transform: 'perspective(300px) rotateY(180deg) scale(1.25)', offset: .5 }, { transform: 'perspective(300px) rotateY(360deg) scale(1)' }],
      { duration: 620, easing: 'ease-in-out', composite: 'replace' })), 30);
  }, { passive: true });
}
