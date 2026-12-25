/* الأيقونات المجسمة (مرندرة بـ Blender) وتأثير الضغط على الشاشة. */
const icon3d = name => `<img class="ic3d" src="brand/3d/${name}.webp" alt="" width="64" height="64" decoding="async">`;
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* مذنب صغير بيلف حوالين مكان الضغطة ويختفي. t من 0 لـ 1 */
  const SIZE = 80, clamp = v => Math.max(0, Math.min(1, v)), out = t => 1 - (1 - t) ** 3;
  function draw(g, t, scale) {
    const fade = clamp((1 - t) / .35), head = out(clamp(t / .75)), tail = out(clamp((t - .18) / .82));
    const at = k => { const a = -2.6 + k * 5.2, r = 23 - k * 7; return [SIZE / 2 + Math.cos(a) * r, SIZE / 2 + Math.sin(a) * r * .72]; };
    g.lineCap = 'round'; g.globalAlpha = fade; g.shadowBlur = 8 * scale;
    for (const [width, color] of [[4.5, '#f4a940'], [1.8, '#fff3d6']]) {
      g.strokeStyle = g.shadowColor = color;
      let from = at(tail);
      for (let i = 1; i < 20; i++) { const to = at(tail + (head - tail) * i / 19); g.lineWidth = Math.max(.4, width * i / 19); g.beginPath(); g.moveTo(...from); g.lineTo(...to); g.stroke(); from = to; }
    }
    g.fillStyle = '#fff'; g.shadowColor = '#ffd27a'; g.beginPath(); g.arc(...at(head), 2.4 * fade, 0, 7); g.fill();
  }
  function burst(x, y, host) {
    const box = document.createElement('canvas'), k = devicePixelRatio || 1, g = box.getContext('2d'), born = performance.now();
    box.className = 'tap-fx'; box.setAttribute('aria-hidden', 'true');
    box.width = box.height = SIZE * k; box.style.left = x - SIZE / 2 + 'px'; box.style.top = y - SIZE / 2 + 'px';
    host.append(box);
    const step = now => {
      const t = Math.max(0, now - born) / 420;
      if (t >= 1 || !box.isConnected) return box.remove();
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, SIZE, SIZE); draw(g, t, k); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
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
