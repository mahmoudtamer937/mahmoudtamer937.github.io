/* تبويب "محتاج إيه؟": صاحب المكان يكتب طلبه، والمساعد يرد من بيانات المكان ويوديه للمكان الصح.
   مجاني وشغال على الجهاز بالكلمات المفتاحية، مش نموذج ذكاء اصطناعي. */
const HOWTO = [
  ['خصم|عرض|عروض|كوبون|offer|discount', 'Make an offer or a discount code here:', 'coupons'],
  ['موظف|حساب للعامل|استقبال|staff', 'Create an account for each employee here:', 'access'],
  ['حضور|اجازه|انصراف|attendance', 'Record attendance and leave here:', 'attendance'],
  ['مصروف|صرفت|ايجار|كهربا|سلفه|expense', 'Record what you paid here:', 'money'],
  ['اجل|مديون|سلف العملاء|credit', 'Write down what clients owe here:', 'debts'],
  ['مورد|supplier', 'Your suppliers are here:', 'suppliers'],
  ['فاتوره|invoice', 'Make an invoice with your shop identity here:', 'invoices'],
  ['تقرير|اطبع|اكسيل|report|excel', 'Print or download your reports here:', 'reports'],
  ['تقفيل|اقفل اليومه|اقفل الدرج|close the day', 'Count the drawer and close the day here:', 'close'],
  ['اقفل يوم|اجازه المكان|يوم قفل|holiday', 'Choose your days off here:', 'holidays'],
  ['بوستر|بوست|اعلان|تسويق|poster|post', 'Ready posts and your door poster are here:', 'grow'],
  ['تقييم|رضا|رايهم|review|survey', 'Ask clients for their opinion here:', 'survey'],
  ['صور|صوره|photo', 'Add photos of your place here:', 'photos'],
  ['فرع|branch', 'Add a branch and compare here:', 'branches'],
  ['سعر|اسعار|خدمه|مواعيد الشغل|service|price|hours', 'Add or change services and prices here:', 'settings']
];
const assistLog = [];
function assistReply(text, s) {
  const q = norm(text), go = tab => ` <a class="answer-link" href="#/owner/${tab}">${t(TABS[tab])}</a>`;
  const how = HOWTO.find(([words]) => has(q, words));
  /* سؤال عن رقم (مكسبي كام) يترد من البيانات، وطلب (أعمل إيه فين) يودّي للتبويب */
  if (has(q, 'كام|مكسب|ربح|خساره|دخل|فاضي|مخزون|غايب|زباين|محتاج|اعمل ايه|profit|income|free|stock')) { const a = ownerAnswer(q, s); if (a) return a; }
  if (how) return t(how[1]) + go(how[2]);
  return ownerAnswer(q, s) || t('I did not get that. Try: my profit today, make an offer, add an employee, print a report.');
}
TABS.help = 'Need anything?';
SECTIONS.push(['help', 'Need anything?', ['help'], '<path d="M12 3l2 5.5L19.5 10 14 12l-2 6-2-6-5.5-2L10 8.5zM19 16v5M16.5 18.5h5"/>']);
PAGES.help = s => `<div class="card assist"><h3>${t('Tell me what you need')}</h3>
    <div class="assist-log" aria-live="polite">${assistLog.filter(m => m.shop === s.id).slice(-8).map(m => `<p class="mine">${esc(m.q)}</p><p class="bot">${m.a}</p>`).join('')}</div>
    <form data-form="assist" class="row"><input name="q" maxlength="80" required placeholder="${t('Example: I want to make an offer')}" aria-label="${t('Tell me what you need')}"><button class="btn acc">${t('Send')}</button></form>
    <div class="assist-chips">${['My profit today', 'What needs me?', 'Make an offer', 'Add an employee', 'Record an expense', 'Print a report'].map(k => `<button type="button" data-act="assist-chip" data-q="${esc(t(k))}">${t(k)}</button>`).join('')}</div></div>
  ${daySummary(s)}`;
const assistAsk = text => { const s = me(); assistLog.push({ shop: s.id, q: text, a: assistReply(text, s) }); render(true); };
FORM.assist = f => { const q = f.elements.q.value.trim(); if (q) assistAsk(q); };
ACT['assist-chip'] = el => assistAsk(el.dataset.q);
