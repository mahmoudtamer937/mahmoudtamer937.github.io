/* أكواد الخصم: صاحب المكان يعملها من الإعدادات، والعميل يكتبها وهو بيحجز. */
const couponCode = v => String(v || '').replace(/\s+/g, '').toUpperCase();
/* النسبة لو الكود شغال، وإلا 0. النسخة الحقيقية بتسأل القاعدة (cloud.js بيبدلها) */
let findCoupon = async (s, code) => (s.coupons || []).find(c => c.active && c.code === code && c.until >= now(s).date)?.percent || 0;
const discounted = (total, percent) => Math.round(total * (100 - percent) / 100);
let couponsReady = true; // false لو القاعدة لسه من غير update-4.sql

/* خانة الكود تحت فورم الحجز */
function couponField(s) {
  if (!couponsReady || wiz.moveId) return '';
  return `<div class="coupon"><label>${t('Discount code (if you have one)')}<input data-on="wcoupon" maxlength="20" dir="ltr" value="${esc(wiz.coupon || '')}" autocapitalize="characters"></label><button type="button" class="btn line sm" data-act="coupon">${t('Apply')}</button></div>
  ${wiz.off && wiz.total ? `<p class="good">${t('{n}% off: you pay {amount}', { n: wiz.off, amount: money(discounted(wiz.total, wiz.off), s) })}</p>` : ''}`;
}
ACT.coupon = async () => {
  const s = shopById(wiz.shopId), code = couponCode(wiz.coupon);
  if (!code) return;
  wiz.off = await findCoupon(s, code).catch(() => 0);
  render(true);
  toast(t(wiz.off ? 'Code applied' : 'This code is not valid'));
};

/* كارت الأكواد في الإعدادات */
const couponCard = s => !couponsReady ? '' : `<div class="card"><h3>${t('Discount codes')}</h3>
  ${table([t('Code'), t('Discount'), t('Valid until'), ''], (s.coupons || []).filter(c => c.active).map(c => [`<bdi>${esc(c.code)}</bdi>${c.in_game ? ' 🎁' : ''}${c.is_offer ? ' 🏷️' : ''}`, c.percent + '%', c.until, `<button class="btn bad sm" data-act="del-coupon" data-id="${esc(c.id)}">${t('Delete')}</button>`]))}
  <form data-form="coupon">${field('Code', 'name="code" dir="ltr" maxlength="20" minlength="3" required')}${field('Discount %', 'name="percent" inputmode="numeric" required')}${field('Valid until', `name="until" type="date" min="${bizToday(s)}" value="${bizToday(s)}" required`)}${extrasReady ? `<label class="check"><span><input type="checkbox" name="game"> ${t('Put this code in the card game, so more clients see your place')}</span></label>` : ''}${offersReady ? `<label class="check"><span><input type="checkbox" name="offer"> ${t('Show it in Today’s offers (valid for today’s bookings only)')}</span></label>` : ''}<button class="btn">${t('Add code')}</button></form></div>`;
FORM.coupon = f => {
  const s = me(), code = couponCode(f.elements.code.value), percent = num(f.elements.percent.value), is_offer = !!f.elements.offer?.checked, until = is_offer ? bizToday(s) : f.elements.until.value;
  if (code.length < 3 || !Number.isInteger(percent) || percent < 1 || percent > 90 || !(until >= bizToday(s))) return toast(t('Check the details'));
  const old = (s.coupons ||= []).find(c => c.code === code);
  const in_game = !!f.elements.game?.checked;
  if (old) Object.assign(old, { percent, until, active: true, in_game, is_offer }); else s.coupons.push({ id: uid(), code, percent, until, active: true, in_game, is_offer });
  done('Saved');
};
ACT['del-coupon'] = el => { const c = me().coupons.find(x => x.id === el.dataset.id); if (c) { c.active = false; done(); } };
TABS.coupons = 'Offers and codes';
PAGES.coupons = s => couponCard(s) || `<div class="card">${t('This feature needs the latest database update.')}</div>`;
