/* خلفية الدولة: لوحة طويلة مرندرة بـ Blender ثابتة ورا الصفحة، وبتتحرك مع السكرول
   (فوق السما والأهرامات، ومع النزول الرملة والجمال بتقرب).
   دولة جديدة = brand/countries/<code>/tall-port.webp و tall-land.webp. */
(() => {
const box = document.getElementById('desert');
if (!box) return;
const img = box.querySelector('img');
let waiting = false;
function move() {
  waiting = false;
  const view = box.clientHeight, room = img.offsetHeight - view;
  if (room <= 0) { img.style.transform = ''; return; }
  // في الصفحة الطويلة الخلفية بتخلص مع آخر الصفحة، وفي القصيرة بتتحرك أبطأ من السكرول ومابتجريش
  const span = Math.max(document.documentElement.scrollHeight - innerHeight, room);
  img.style.transform = `translate3d(0,${-Math.min(1, Math.max(0, scrollY / span)) * room}px,0)`;
}
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(move); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
img.addEventListener('load', ask);
new ResizeObserver(ask).observe(document.body);
ask();
})();
