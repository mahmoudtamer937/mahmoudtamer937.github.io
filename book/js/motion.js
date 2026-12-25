/* الأيقونات المجسمة (مرندرة بـ Blender) وتأثير الضغط على الشاشة. */
const icon3d = name => `<img class="ic3d" src="brand/3d/${name}.webp" alt="" width="64" height="64" decoding="async">`;
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* علامة سرعة: برق بيلمع ووراه خطوط جري */
  const BOLT = '<svg viewBox="0 0 24 24"><path d="M13.5 2 4 13.5h6.2L9 22l10-12.2h-6.4z"/></svg>';
  function burst(x, y, host) {
    const box = document.createElement('div');
    box.className = 'tap-fx'; box.setAttribute('aria-hidden', 'true');
    box.style.left = x + 'px'; box.style.top = y + 'px';
    box.innerHTML = BOLT + '<i></i><i></i><i></i>';
    host.append(box);
    box.firstChild.animate([{ transform: 'translate(12px,6px) skewX(-18deg) scale(.4)', opacity: 0 }, { transform: 'translate(0,0) skewX(-6deg) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-3px,-2px) skewX(-8deg) scale(1.1)', opacity: 1, offset: .65 },
      { transform: 'translate(-16px,-8px) skewX(-14deg) scale(.8)', opacity: 0 }], { duration: 480, easing: 'linear', fill: 'forwards' });
    box.querySelectorAll('i').forEach((line, n) => line.animate([{ transform: 'translateX(0) scaleX(.2)', opacity: 0 }, { transform: 'translateX(12px) scaleX(1)', opacity: 1, offset: .4 }, { transform: 'translateX(34px) scaleX(.3)', opacity: 0 }],
      { duration: 380, delay: n * 40, easing: 'ease-out', fill: 'both' }));
    setTimeout(() => box.remove(), 500);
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
