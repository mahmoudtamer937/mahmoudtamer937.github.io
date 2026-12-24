/* الأيقونات المجسمة (مرندرة بـ Blender) وتأثير الضغط على الشاشة. */
const icon3d = name => `<img class="ic3d" src="brand/3d/${name}.webp" alt="" width="64" height="64" decoding="async">`;
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const COLORS = ['#f4a940', '#0f7a66', '#ef6f53', '#345fc4', '#c93f68'];
  function burst(x, y, host) {
    const box = document.createElement('div');
    box.className = 'tap-fx'; box.setAttribute('aria-hidden', 'true');
    box.style.left = x + 'px'; box.style.top = y + 'px';
    host.append(box);
    const ring = document.createElement('i'); ring.className = 'ring'; box.append(ring);
    ring.animate([{ transform: 'scale(.2)', opacity: .9 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    const turn = Math.random() * Math.PI;
    for (let i = 0; i < 7; i++) {
      const dot = document.createElement('i'), a = turn + i * Math.PI * 2 / 7, d = 26 + Math.random() * 18;
      dot.className = 'dot'; dot.style.background = COLORS[i % COLORS.length]; box.append(dot);
      dot.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'forwards' });
    }
    setTimeout(() => box.remove(), 560);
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
