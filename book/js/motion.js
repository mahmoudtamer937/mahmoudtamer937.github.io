/* الأيقونات المجسمة (مرندرة بـ Blender) وتأثير الضغط على الشاشة. */
const icon3d = name => `<img class="ic3d" src="brand/3d/${name}.webp" alt="" width="64" height="64" decoding="async">`;
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* علامة صح Bookvo بتترسم بسرعة، ووراها خطوط هوا وفي آخرها شرار. t من 0 لـ 1 */
  const SIZE = 150, rnd = n => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };
  const out = t => 1 - (1 - t) ** 3, clamp = v => Math.max(0, Math.min(1, v));
  function draw(g, t) {
    const x = SIZE / 2, y = SIZE / 2, fade = clamp((1 - t) / .28), p = out(clamp(t / .42));
    const P = [[x - 24, y - 2], [x - 8, y + 16], [x + 34, y - 30]], L1 = 24, L2 = 62, d = p * (L1 + L2);
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const tip = d <= L1 ? lerp(P[0], P[1], d / L1) : lerp(P[1], P[2], (d - L1) / L2);
    const stroke = (color, width, glow, alpha, pts) => { g.globalAlpha = alpha; g.shadowColor = g.strokeStyle = color; if (glow !== null) g.shadowColor = glow[0]; g.shadowBlur = glow ? glow[1] : 0; g.lineWidth = width;
      g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
    g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 5; i++) {
      const s = clamp((t - i * .035) / .55); if (!s || s >= 1) continue;
      const yy = y - 20 + i * 10, end = x - 66 + 58 * out(s), len = 14 + 30 * (1 - s) * rnd(i + 1), gr = g.createLinearGradient(end - len, 0, end, 0);
      gr.addColorStop(0, 'rgba(47,209,171,0)'); gr.addColorStop(1, i % 2 ? '#f4a940' : '#2fd1ab');
      stroke(gr, 3, null, 1 - s, [[end - len, yy], [end, yy]]);
    }
    const path = d > L1 ? [P[0], P[1], tip] : [P[0], tip], scale = devicePixelRatio || 1;
    stroke('#f4a940', 11, ['#ffb938', 22 * scale], fade, path);
    stroke('#fff6df', 3.5, ['#ffb938', 8 * scale], fade, path);
    g.globalAlpha = p < 1 ? 1 : fade * clamp(1 - (t - .42) / .2); g.shadowColor = g.fillStyle = '#fff'; g.shadowBlur = 20 * scale; g.beginPath(); g.arc(...tip, 5, 0, 7); g.fill();
    const s = clamp((t - .36) / .6);
    if (s && s < 1) for (let i = 0; i < 9; i++) {
      const a = -1.9 + i * .34 + rnd(i) * .2, r = 8 + 30 * out(s), q = [P[2][0] + Math.cos(a) * r, P[2][1] + Math.sin(a) * r];
      stroke(i % 2 ? '#2fd1ab' : '#ffd27a', 2.5, ['#2fd1ab', 10 * scale], 1 - s, [q, [q[0] + Math.cos(a) * 9 * (1 - s), q[1] + Math.sin(a) * 9 * (1 - s)]]);
    }
  }
  function burst(x, y, host) {
    const box = document.createElement('canvas'), k = devicePixelRatio || 1, g = box.getContext('2d'), born = performance.now();
    box.className = 'tap-fx'; box.setAttribute('aria-hidden', 'true');
    box.width = box.height = SIZE * k; box.style.left = x - SIZE / 2 + 'px'; box.style.top = y - SIZE / 2 + 'px';
    host.append(box);
    const step = now => {
      const t = Math.max(0, now - born) / 620;
      if (t >= 1 || !box.isConnected) return box.remove();
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, SIZE, SIZE); draw(g, t); requestAnimationFrame(step);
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
