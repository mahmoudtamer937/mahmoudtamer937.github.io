/* إشعارات جوه التطبيق: بتظهر فوق، واحدة ورا التانية، وتختفي لوحدها. كل إشعار مرة في الزيارة. */
const NOTICE_MS = 6000;
const noticeQueue = [], noticeSeen = new Set((() => { try { return JSON.parse(sessionStorage.getItem('bookvo.notices')) || []; } catch (e) { return []; } })());
let noticeOn = false;
function pop(key, html) {
  if (noticeSeen.has(key)) return;
  noticeSeen.add(key);
  try { sessionStorage.setItem('bookvo.notices', JSON.stringify([...noticeSeen])); } catch (e) { /* التخزين مقفول */ }
  noticeQueue.push(html); nextNotice();
}
function nextNotice() {
  if (noticeOn || !noticeQueue.length) return;
  if ($('#modal').open) return void setTimeout(nextNotice, 1000);
  noticeOn = true;
  const el = document.createElement('div');
  el.className = 'notice-pop'; el.setAttribute('role', 'status');
  el.innerHTML = `${noticeQueue.shift()}<button class="x" aria-label="${t('Close')}">×</button>`;
  document.body.appendChild(el);
  const out = () => { if (el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => { el.remove(); noticeOn = false; nextNotice(); }, 300); };
  const timer = setTimeout(out, NOTICE_MS);
  el.addEventListener('click', e => { if (e.target.closest('.x, a, [data-act]')) { clearTimeout(timer); setTimeout(out); } });
}
/* مواعيدك القريبة ومعاد زيارتك الجاية (كانوا كروت ثابتة) */
upcomingBanner = () => {
  for (const { b, s } of myUpcoming()) {
    const left = minutesLeft(b, s);
    if (left <= 0 || left > 10080) continue;
    const stage = left <= 120 ? 'h' : left <= 1440 ? 'd' : 'w';
    const title = stage === 'h' ? t('Your booking is in less than two hours') : stage === 'd' ? t('Your booking is within a day') : t('{n} days left until your booking', { n: Math.ceil(left / 1440) });
    pop(b.id + stage, `${icon('bell')}<div><b>${title}</b><br>${esc(dn(s, s.name))} · ${whenText(b)}</div>`);
  }
  for (const { b, s } of nextVisits())
    pop('next' + b.id, `${icon('calendar')}<div><b>${joke(s)}</b><br><span class="mut">${esc(dn(s, s.name))} · ${t('Last time: {day}', { day: dayName(b.date) })}</span></div><button class="btn acc sm" data-act="again" data-id="${esc(b.id)}">${t('Book again')}</button>`);
  return '';
};
