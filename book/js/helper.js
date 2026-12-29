/* المساعد: بيفهم أسئلة بسيطة بالكلمات المفتاحية ويرد من بيانات الموقع نفسه.
   مجاني وشغال على الجهاز. مش نموذج ذكاء اصطناعي؛ ده محتاج خادم ومفتاح خدمة. */
const norm = v => String(v).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u065f]/g, '');
const has = (q, words) => words.split('|').some(w => q.includes(norm(w)));
const WORDS = { barber: 'حلاق|احلق|barber|haircut', salon: 'كوافير|salon', clinic: 'دكتور|عياده|كشف|doctor|clinic', dentist: 'اسنان|سنان|dentist', carwash: 'مغسله|اغسل العربيه|غسيل عربيه|car wash', mechanic: 'ميكانيكي|ورشه|mechanic', plumber: 'سباك|plumber', electric: 'كهربائي|كهربا|electric', pitch: 'ملعب|كوره|pitch', hotel: 'فندق|hotel', restaurant: 'مطعم|ترابيزه|restaurant', delivery: 'دليفري|مندوب|توصيل|اوصل|delivery|courier' };
const shopLinks = list => list.slice(0, 4).map(s => `<a class="answer-link" href="#/shop/${esc(s.id)}">${esc(dn(s, s.name))} · ${esc(place(s.city))}</a>`).join('');

function ownerAnswer(q, s) {
  const today = bizToday(s), first = today.slice(0, 8) + '01';
  if (has(q, 'مكسب|ربح|خساره|كسبت|دخل|ايراد|profit|income')) {
    const d = has(q, 'النهارده|اليوم|today'), x = statement(s, d ? today : first, today);
    return t(d ? 'Today: income {income}, net {profit}.' : 'This month: income {income}, net {profit}.', { income: cash(x.revenue), profit: cash(x.profit) }) + ` <a href="#/owner/books">${t('My accountant')}</a>`;
  }
  if (has(q, 'مخزون|بضاعه|stock')) { const low = db.products.filter(p => p.shopId === s.id && p.qty <= 2); return (low.length ? t('Almost out of stock: {names}', { names: low.map(p => esc(dn(s, p.name))).join('، ') }) : t('Stock is fine.')) + ` <a href="#/owner/stock">${t('Stock')}</a>`; }
  if (has(q, 'فاضي|فاضيه|free')) return (modeOf(s) === 'time' && s.services.length ? t('Free times today: {n}', { n: slots(s, '', today, Math.min(...s.services.map(x => x.dur))).length }) : '') + ` <a href="#/owner/grow">${t('Marketing')}</a>`;
  if (has(q, 'بطل|زباين|عملاء|clients')) return t('{n} clients have gone quiet.', { n: clientList(s).filter(c => SEGMENTS.lost.test(c, s)).length }) + ` <a href="#/owner/grow">${t('Marketing')}</a>`;
  if (has(q, 'محتاج|اعمل ايه|تنبيه|to do')) return advice(s).map(a => a.text).join('<br>');
  if (has(q, 'سعر|خدمه|service|price')) return `${t('Add or change services and prices here:')} <a href="#/owner/settings">${t('Settings')}</a>`;
  return null;
}
function answer(text) {
  const q = norm(text), s = location.hash.startsWith('#/owner') && me();
  if (s) { const a = ownerAnswer(q, s); if (a) return a; }
  if (has(q, 'حجوزاتي|ميعادي|حجزي|الغي|my booking')) return `${t('Your bookings are here, you can change or cancel them:')} <a href="#/my">${t('My bookings')}</a>`;
  if (has(q, 'صاحب|اسجل|محلي|مكاني|register')) return `${t('Register your place here:')} <a href="#/owner">${t('For shop owners')}</a>`;
  if (has(q, 'ادفع|دفع|pay')) return t('You pay on the spot. Some places also accept a transfer, shown on their booking page.');
  const type = Object.keys(WORDS).find(k => TYPES[k]?.live && has(q, WORDS[k])) || liveTypes().find(k => has(q, t(TYPES[k].label)));
  const area = db.shops.map(x => x.city).find(c => q.includes(norm(c)) || q.includes(norm(place(c))));
  if (type || area) {
    const list = db.shops.filter(x => typeOf(x).live && (!type || x.type === type) && (!area || x.city === area)).sort((a, b) => rating(b.id).avg - rating(a.id).avg);
    return list.length ? t('Here is what I found:') + shopLinks(list) : t('I found nothing for that yet, try another area or service.');
  }
  return t('I can find you a place, show your bookings, or answer a business owner about profit, stock and free times. Try: I need a doctor.');
}
{
  const box = document.createElement('div');
  box.className = 'helper';
  box.innerHTML = `<div class="helper-panel" hidden role="dialog" aria-label="Assistant"><div class="helper-log" aria-live="polite"></div><div class="helper-chips"></div><form class="helper-form"><input name="q" maxlength="120" autocomplete="off"><button class="btn sm">›</button></form></div><button class="helper-fab" type="button" aria-label="Assistant" aria-expanded="false">${icon3d('chat')}</button>`;
  document.body.append(box);
  /* الزرار مكانه في الشريط اللي فوق عشان ما يغطيش الأسعار والخانات */
  const button = box.querySelector('.helper-fab'); button.classList.add('hbtn'); button.innerHTML = icon('chat'); document.querySelector('#favbtn').before(button);
  const panel = box.querySelector('.helper-panel'), log = box.querySelector('.helper-log'), form = box.querySelector('form'), chips = box.querySelector('.helper-chips'), fab = button;
  const say = (html, mine) => { const p = document.createElement('div'); p.className = mine ? 'mine' : 'bot'; p.innerHTML = html; log.append(p); log.scrollTop = log.scrollHeight; };
  const ask = text => { say(esc(text), true); say(answer(text)); };
  const open = on => {
    panel.hidden = !on; fab.setAttribute('aria-expanded', on);
    if (!on) return;
    const owner = location.hash.startsWith('#/owner') && me();
    form.elements.q.placeholder = t('Ask me anything about the site');
    chips.innerHTML = (owner ? ['My profit today', 'What needs me?', 'Free times'] : ['I need a doctor', 'I need a courier', 'My bookings']).map(k => `<button type="button">${t(k)}</button>`).join('');
    if (!log.children.length) say(t('Hi, I am the Bookvo assistant. What do you need?'));
  };
  fab.addEventListener('click', () => open(panel.hidden));
  chips.addEventListener('click', e => { if (e.target.tagName === 'BUTTON') ask(e.target.textContent); });
  form.addEventListener('submit', e => { e.preventDefault(); const q = form.elements.q.value.trim(); if (q) ask(q); form.reset(); });
  log.addEventListener('click', e => { if (e.target.closest('a')) open(false); });
}
