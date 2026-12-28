/* بنود صاحب المكان: يضيف أي بند في أي تبويب، ويعدّل اللي مسجله. */
let editsReady = true; // false في النسخة الحقيقية لحد ما update-12.sql يتشغل
const FIELDS = { name: 'Name', amount: 'Amount', note: 'Details', phone: 'Mobile', day: 'Day of the month', every: 'Every how many days' };
const NUMBERS = ['amount', 'day', 'every'];
const editable = d => Object.keys(FIELDS).filter(k => k in d);
const editButton = id => { const r = myRecord(id); return r && editable(r.data).length ? `<button class="btn line sm" data-act="edit-record" data-id="${esc(id)}">${t('Edit')}</button>` : ''; };
{
  const remove = removeButton;
  removeButton = id => editButton(id) + remove(id);
}
ACT['edit-record'] = el => {
  const r = myRecord(el.dataset.id);
  if (!r) return;
  modal(`<h3>${t('Edit')}</h3><form data-form="edit-record" data-id="${esc(r.id)}">${editable(r.data).map(k => field(FIELDS[k], `name="${k}" maxlength="${k === 'note' ? 200 : 40}" ${NUMBERS.includes(k) ? 'inputmode="decimal"' : ''} ${k === 'name' ? 'required' : ''} value="${esc(r.data[k] ?? '')}"`)).join('')}<button class="btn acc">${t('Save')}</button></form>`);
};
FORM['edit-record'] = f => {
  const r = myRecord(f.dataset.id);
  if (!r) return;
  const next = { ...r.data };
  for (const k of editable(r.data)) {
    const v = f.elements[k].value.trim();
    if (NUMBERS.includes(k)) {
      const n = v ? num(v) : '';
      if (v && !(n > 0) && !(r.data.tab && n === 0)) return toast(t('Check the details'));
      if (!v && !r.data.tab) return toast(t('Check the details'));
      next[k] = n;
    } else next[k] = v;
  }
  if (!next.name) return toast(t('Check the details'));
  r.data = next; closeModal(); done('Saved');
};

/* خانة "بنود من عندك" تحت كل تبويب */
function itemsCard(s, tab) {
  if (!recordsReady || !editsReady || tab === 'help') return '';
  const list = records(s, 'item').filter(r => r.data.tab === tab);
  return `<div class="card own-items"><h3>${t('Your own items')}</h3><p class="mut">${t('Add anything missing here. These notes are for you and do not change the accounts.')}</p>
    ${list.map(({ id, data: d }) => `<div class="row between att"><b>${esc(d.name)}</b>${d.amount === '' || d.amount == null ? '' : `<span>${cash(d.amount)}</span>`}<span class="mut">${esc(d.note || '')}</span><span>${removeButton(id)}</span></div>`).join('')}
    <details><summary>${t('+ Add an item')}</summary><form data-form="item" data-tab="${esc(tab)}">${field('Name', 'name="name" required maxlength="40"')}${field('Amount (optional)', 'name="amount" inputmode="decimal"')}${field('Details', 'name="note" maxlength="200"')}<button class="btn acc">${t('Add')}</button></form></details></div>`;
}
FORM.item = f => {
  const e = f.elements, name = e.name.value.trim(), raw = e.amount.value.trim(), amount = raw ? num(raw) : '';
  if (!name || (raw && !(amount >= 0))) return toast(t('Check the details'));
  addRecord(me(), 'item', { tab: f.dataset.tab, name, amount, note: e.note.value.trim() });
  done('Recorded');
};
{
  const base = ownerPage;
  ownerPage = tab => {
    const html = base(tab), s = me();
    if (!s || staffOnly(s)) return html;
    return html + itemsCard(s, Object.hasOwn(TABS, tab) ? tab : 'today');
  };
}
