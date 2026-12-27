/* "بلّغ عن المكان": البلاغ بيوصل لمدير الموقع، ومابيوقفش المكان لوحده. */
let reportsReady = true; // cloud.js بيقفلها لو القاعدة لسه من غير update-7.sql
const REPORT_REASONS = { fake: 'The place does not exist', money: 'Asked for money and did not deliver', wrong: 'Wrong details or prices', bad: 'Bad or unsafe behaviour', other: 'Something else' };
let sendReport = async (shopId, reason, body) => { (db.reports ||= []).push({ id: uid(), shop_id: shopId, reason, body }); save(); };
ACT.report = el => modal(`<h2>${t('Report this place')}</h2><form data-form="report" data-id="${esc(el.dataset.id)}">
  <label>${t('What is wrong?')}<select name="reason">${Object.entries(REPORT_REASONS).map(([k, v]) => opt(k, t(v))).join('')}</select></label>
  <label>${t('Details (optional)')}<textarea name="body" rows="3" maxlength="500"></textarea></label><button class="btn acc">${t('Send')}</button></form>`);
FORM.report = async f => {
  try { await sendReport(f.dataset.id, f.elements.reason.value, f.elements.body.value.trim()); closeModal(); toast(t('We got your report and will look into it')); }
  catch (e) { toast(t('Could not reach the server, try again')); }
};
{
  const base = shopPage;
  shopPage = id => base(id) + (reportsReady && shopById(id) ? `<p class="report-link"><button data-act="report" data-id="${esc(id)}">${t('Report this place')}</button></p>` : '');
}
