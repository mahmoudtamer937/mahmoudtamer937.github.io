/* خلفية الدولة: لوحة طويلة مرندرة بـ Blender ثابتة ورا الصفحة، وبتتحرك مع السكرول
   (فوق السما والأهرامات، ومع النزول الرملة والجمال بتقرب).
   دولة جديدة = brand/countries/<code>/tall-port.webp و tall-land.webp. */
(() => {
const box = document.getElementById('desert');
if (!box) return;
const img = box.querySelector('img.bg'), pan = box.querySelector('.pan'); // المناطيد جوه .pan فبتتحرك مع اللوحة
let waiting = false;
/* المتصفح الحديث بيحرك الصورة بنفسه مع السكرول (ScrollTimeline): من غير تأخير ولا تقطيع */
const native = 'ScrollTimeline' in window;
let anim = null, last = '';
function move() {
  waiting = false;
  const view = box.clientHeight, room = pan.offsetHeight - view, max = document.documentElement.scrollHeight - innerHeight;
  // في الصفحة الطويلة الخلفية بتخلص مع آخر الصفحة، وفي القصيرة بتتحرك أبطأ من السكرول ومابتجريش
  const span = Math.max(max, room), at = y => `translate3d(0,${room > 0 ? -Math.min(1, Math.max(0, y / span)) * room : 0}px,0)`;
  if (!native) { pan.style.transform = at(scrollY); return; }
  const end = at(max);
  if (end + room === last) return;
  last = end + room;
  anim?.cancel();
  anim = pan.animate({ transform: [at(0), end] }, { fill: 'both', timeline: new ScrollTimeline({ source: document.documentElement }) });
}
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(move); } };
if (!native) addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
img.addEventListener('load', ask);
new ResizeObserver(ask).observe(document.body);
new ResizeObserver(ask).observe(pan);
ask();
})();
