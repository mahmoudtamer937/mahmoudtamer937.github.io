/* مشهد الدولة الحي: خلفية مرندرة بـ Blender، وفوقها طبقات بتتحرك (فلوكة، نخل، طيور، شمس) ومية بتتموج على canvas.
   دولة جديدة = فولدر brand/countries/<code> وسطر هنا. المقاسات نسبة مئوية من الخلفية [يسار، فوق، عرض، ارتفاع]. */
(() => {
const SCENES = {
  eg: { water: 88.5, sun: [10.9, 23.5], boat: [27, 60, 13.94, 35.25],
    palms: [['palm-left', [0, 25.62, 26.88, 74.38], '32% 100%'], ['palm-right', [75.56, 40.75, 24.44, 59.25], '74% 100%']] }
};

const sceneCache = {};
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const place = ([l, t, w, h]) => `left:${l}%;top:${t}%;width:${w}%;height:${h}%`;

function buildScene(code) {
  const c = SCENES[code], dir = `brand/countries/${code}/`, el = document.createElement('div');
  const img = (name, cls, style = '') => `<img class="${cls}" src="${dir}${name}.webp" alt="" style="${style}" decoding="async">`;
  const bird = (top, size, dur, delay) => `<svg class="bird" viewBox="0 0 40 16" style="top:${top}%;width:${size}%;--dur:${dur}s;--delay:${delay}s"><path d="M1 12Q10 0 20 11Q30 0 39 12"/></svg>`;
  el.className = 'scene'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="stage">${img('base', 'base')}<span class="sun-glow" style="left:${c.sun[0]}%;top:${c.sun[1]}%"></span>
    ${bird(14, 1.5, 75, 0)}${bird(18, 1.1, 75, 2.2)}
    <canvas style="top:${c.water}%;height:${100 - c.water}%"></canvas>
    <div class="boat" style="${place(c.boat)}">${img('boat', '')}</div>
    ${c.palms.map(([n, box, origin]) => img(n, 'palm', `${place(box)};transform-origin:${origin}`)).join('')}</div>`;
  return el;
}

/* المية: كل سطر من الخلفية بيتزاح موجة صغيرة، ومعاه انعكاس الفلوكة ولمعة الشمس */
function drawWater(el, c, t) {
  const cv = el.querySelector('canvas'), base = el.querySelector('.base'), boat = el.querySelector('.boat'), bi = boat.firstElementChild;
  if (!base.complete || !base.naturalWidth || !cv.clientWidth) return;
  const W = Math.min(1600, Math.round(cv.clientWidth * (devicePixelRatio || 1))), H = Math.round(W * cv.clientHeight / cv.clientWidth);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), sy = base.naturalHeight * c.water / 100, sh = base.naturalHeight - sy, wave = (y, k) => Math.sin(y * k - t * 1.1) + Math.sin(y * k * .47 + t * .7);
  for (let y = 0; y < H; y += 2) {
    const near = y / H, dx = wave(y, .42) * (.35 + near * 1.5) * W / 900;
    g.drawImage(base, 0, sy + sh * y / H, base.naturalWidth, sh * 2 / H, dx - 5, y, W + 10, 2);
  }
  if (bi.complete && bi.naturalWidth) {  // انعكاس الفلوكة تحتها
    const s = boat.offsetParent, k = W / cv.clientWidth, m = new DOMMatrixReadOnly(getComputedStyle(boat).transform);
    const x = (boat.offsetLeft + m.m41) * k, w = boat.offsetWidth * k, h = boat.offsetHeight * k, top = (boat.offsetTop + boat.offsetHeight * .97 + m.m42 - s.offsetHeight * c.water / 100) * k;
    g.globalAlpha = .2;
    for (let y = Math.max(0, -top); top + y < H && y < h; y += 2)
      g.drawImage(bi, 0, bi.naturalHeight * (1 - (y + 2) / h), bi.naturalWidth, bi.naturalHeight * 2 / h, x + wave(y, .3) * 1.5 * k, top + y, w, 2);
  }
  g.fillStyle = '#ffe2ae';
  for (let i = 0; i < 24; i++) {  // لمعة
    const a = Math.max(0, Math.sin(t * (.6 + i % 5 * .13) + i * 7.3));
    g.globalAlpha = a * a * a * .35;
    g.fillRect((i * 0.618 % 1) * .55 * W + Math.sin(i) * 20, (i * 0.377 % 1) * H, (3 + i % 7) * W / 900, 1.2);
  }
  g.globalAlpha = 1;
}

let sceneLoop = 0;
function tickScene(now) {
  const el = document.querySelector('.scene');
  if (!el) { sceneLoop = 0; return; }
  const r = el.getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight && !document.hidden) drawWater(el, SCENES[el.dataset.code], still() ? 0 : now / 1000);
  sceneLoop = requestAnimationFrame(tickScene);
}

/* الصفحة بتترسم من جديد مع كل اختيار، فبنحتفظ بنفس المشهد ونرجعه مكانه عشان الحركة تكمل */
function mountScene() {
  const slot = document.querySelector('.scene-slot:empty');
  if (!slot || !SCENES[slot.dataset.code]) return;
  const code = slot.dataset.code, el = sceneCache[code] ||= buildScene(code);
  el.dataset.code = code; el.style.setProperty('--now', `${-performance.now() / 1000}s`); slot.append(el);
  if (!sceneLoop) sceneLoop = requestAnimationFrame(tickScene);
}
new MutationObserver(mountScene).observe(document.getElementById('app'), { childList: true, subtree: true });
})();
