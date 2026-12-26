/* لعبة "اختار كارت واكسب": ورا كل كارت كود خصم حقيقي من مكان وافق إن كوده يدخل اللعبة.
   لو مفيش أكواد، اللعبة مابتظهرش خالص. اختيار واحد في اليوم على الجهاز. */
const GAME_LS = 'bookvo.game';
const gameState = () => { try { return JSON.parse(localStorage.getItem(GAME_LS)) || {}; } catch (e) { return {}; } };
const gameKeep = x => { try { localStorage.setItem(GAME_LS, JSON.stringify({ ...gameState(), ...x })); } catch (e) { /* التخزين مقفول */ } };
let prizes = [], pendingPrize = null;
/* النسخة التجريبية (cloud.js بيبدلها) */
let gameCards = async () => db.shops.filter(s => s.approved !== false).flatMap(s => (s.coupons || []).filter(c => c.active && c.in_game && c.until >= now(s).date).map(c => ({ shop_id: s.id, code: c.code, percent: c.percent, until: c.until })));

const today = () => now({ country: DEFAULT_COUNTRY }).date;
const playedToday = () => gameState().day === today();
function gameModal() {
  modal(`<div class="game"><p class="game-kicker">${t('New game, new chance')}</p><h2>${t('Pick a card and win')}</h2>
    <div class="deck">${[0, 1, 2, 3].map(i => `<button data-act="flip" data-i="${i}" aria-label="${t('Card {n}', { n: i + 1 })}"><img src="brand/mark.svg" alt=""><b>?</b></button>`).join('')}</div>
    <p class="mut">${t('Every card hides a discount. One pick a day.')}</p></div>`);
}
ACT.game = gameModal;
ACT.flip = el => {
  if (playedToday() || !prizes.length) return closeModal();
  const p = prizes[Math.floor(Math.random() * prizes.length)], s = shopById(p.shop_id);
  gameKeep({ day: today(), won: p }); $('#game-link').hidden = true;
  el.parentElement.querySelectorAll('button').forEach(b => b.disabled = true);
  el.classList.add('open');
  el.parentElement.insertAdjacentHTML('afterend', `<div class="prize"><b>${t('You won {n}% off at {shop}', { n: p.percent, shop: esc(dn(s, s.name)) })}</b>
    <p class="code" dir="ltr">${esc(p.code)}</p><p class="mut">${t('Valid until {day}', { day: dayName(p.until) })}</p>
    <button class="btn acc" data-act="use-prize">${t('Book with it now')}</button></div>`);
  el.innerHTML = `<b>${p.percent}%</b>`;
};
ACT['use-prize'] = () => {
  const p = gameState().won;
  if (!p) return;
  pendingPrize = p; closeModal(); location.hash = '#/shop/' + p.shop_id; render();
};
{ // الكود بيتكتب لوحده في صفحة المكان
  const base = shopPage;
  shopPage = id => {
    let html = base(id);
    if (pendingPrize?.shop_id === id && wiz?.shopId === id) { Object.assign(wiz, { coupon: pendingPrize.code, off: pendingPrize.percent }); pendingPrize = null; html = base(id); }
    return html;
  };
}
function gameStrip() {
  const won = gameState().won, s = won && shopById(won.shop_id);
  if (s && won.until >= today()) return `<div class="game-strip"><span>${t('Your code at {shop}', { shop: esc(dn(s, s.name)) })}: <bdi><b>${esc(won.code)}</b></bdi> (${won.percent}%)</span><a class="btn acc sm" href="#/shop/${esc(s.id)}">${t('Book')}</a></div>`;
  return prizes.length && !playedToday() ? `<div class="game-strip"><span>🎁 ${t('Pick a card and win')}</span><button class="btn acc sm" data-act="game">${t('Play')}</button></div>` : '';
}
/* بتتفتح لوحدها مرة في اليوم، أول ما الرئيسية تظهر */
async function loadGame() {
  prizes = (await gameCards().catch(() => [])).filter(p => shopById(p.shop_id));
  $('#game-link').hidden = !prizes.length || playedToday();
  if (!prizes.length || playedToday() || (location.hash && location.hash !== '#/')) return;
  render(true);
  if (gameState().asked !== today() && !$('#modal').open) { gameKeep({ asked: today() }); gameModal(); }
}
{ const boot = start; start = async () => { await boot(); await loadGame(); }; }
