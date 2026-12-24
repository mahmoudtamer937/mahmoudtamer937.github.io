/* لوحة صاحب المحل */
const METHODS = { cash: 'كاش', instapay: 'إنستاباي', wallet: 'محفظة', card: 'فيزا' };
const MOVES = { expense: 'مصروف', advance: 'سلفة حلاق', payout: 'صرف مستحقات' };
const TABS = { today: 'اليوم', close: 'التقفيل', barbers: 'جرد الحلاقين', money: 'المصروفات', stock: 'المخزون', clients: 'العملاء', reports: 'التقارير', settings: 'الإعدادات' };
let ov = { date: '', from: '', to: '' };
const me = () => shopById(sessionStorage.getItem('miaadak.owner'));
const stat = (label, value, cls = '') => `<div class="stat"><b class="${cls}">${value}</b><span>${label}</span></div>`;
const table = (head, rows) => rows.length ? `<div class="scroll"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>` : '<p class="mut">مفيش بيانات لسه.</p>';
const methodOptions = () => Object.entries(METHODS).map(([k, v]) => opt(k, v)).join('');
const barberOptions = (s, sel) => s.barbers.filter(b => b.active).map(b => opt(b.id, b.name, sel)).join('');
const num = v => { const n = Number(digits(v)); return Number.isFinite(n) && n >= 0 ? n : NaN; };

function authPage() {
  return `<div class="card"><h2>دخول صاحب المحل</h2><form data-form="login">
   <label>المحل<select name="shop">${db.shops.map(s => opt(s.id, `${s.name} - ${s.city}`)).join('')}</select></label>
   <label>الرقم السري<input name="pin" type="password" inputmode="numeric" required></label>
   <button class="btn">دخول</button> <span class="mut">المحلات التجريبية: 1234</span></form></div>
  <div class="card"><h2>سجّل محلك مجاناً</h2><form data-form="register">
   <label>اسم المحل<input name="name" required maxlength="50"></label>
   <label>المحافظة<select name="gov" data-on="regGov">${options(Object.keys(GOVS))}</select></label>
   <label>المدينة / المركز<select name="city">${options(GOVS['القاهرة'])}</select></label>
   <label>العنوان<input name="address" maxlength="100"></label>
   <label>موبايل المحل<input name="phone" inputmode="tel" dir="ltr" required></label>
   <label>رقم سري للوحة التحكم (4 أرقام أو أكتر)<input name="pin" type="password" inputmode="numeric" minlength="4" required></label>
   <button class="btn acc">إنشاء المحل</button></form></div>`;
}
FORM.login = async f => {
  const s = shopById(f.shop.value);
  if (!s || await hashPin(digits(f.pin.value), s.id) !== s.pin) return toast('الرقم السري غلط');
  sessionStorage.setItem('miaadak.owner', s.id); ov = { date: '', from: '', to: '' }; render();
};
FORM.register = async f => {
  const name = f.elements.name.value.trim(), phone = normPhone(f.phone.value), pin = digits(f.pin.value);
  if (!name || !COUNTRY.phone.test(phone)) return toast('اكتب اسم المحل ورقم موبايل صحيح');
  if (!/^\d{4,}$/.test(pin)) return toast('الرقم السري 4 أرقام على الأقل');
  const s = await makeShop({ name, phone, pin, gov: f.gov.value, city: f.city.value, address: f.address.value.trim(), barbers: ['أنا'] });
  db.shops.push(s); save();
  sessionStorage.setItem('miaadak.owner', s.id); ov = { date: '', from: '', to: '' };
  history.replaceState(null, '', '#/owner/settings'); render(); scrollTo(0, 0); toast('المحل اتسجل. راجع الأسعار والحلاقين');
};
ACT.logout = () => { sessionStorage.removeItem('miaadak.owner'); render(); };
function ownerChange(k, v) { if (k in ov) { ov[k] = v; render(true); } }

function ownerPage(tab) {
  const s = me(); if (!s) return authPage();
  if (!TABS[tab]) tab = 'today';
  const today = bizToday(s);
  ov.date ||= today; ov.to ||= today; ov.from ||= today.slice(0, 8) + '01';
  return `<div class="row between"><h1>${esc(s.name)}</h1><button class="btn line sm" data-act="logout">خروج</button></div>
   <nav class="tabs">${Object.entries(TABS).map(([k, v]) => `<a href="#/owner/${k}" class="${k === tab ? 'on' : ''}">${v}</a>`).join('')}</nav>` + PAGES[tab](s, today);
}
const datePick = (k, label) => `<label>${label}<input type="date" data-on="${k}" value="${ov[k]}"></label>`;
const range = () => `<div class="filters">${datePick('from', 'من')}${datePick('to', 'إلى')}</div>`;

const PAGES = {
  today(s) {
    const list = db.bookings.filter(b => b.shopId === s.id && b.date === ov.date).sort((a, b) => a.start - b.start);
    const l = ledger(s.id, ov.date, ov.date);
    return `<div class="row between">${datePick('date', 'اليوم')}<button class="btn acc" data-act="walkin">+ زبون من الشارع</button></div>
    <div class="stats">${stat('الحجوزات', list.filter(b => ACTIVE.includes(b.status)).length)}${stat('خلصوا', l.paid.length)}${stat('دخل اليوم', money(l.services + l.products + l.tips))}${stat('مجاش', list.filter(b => b.status === 'noshow').length)}</div>
    ${list.length ? list.map(b => {
      const open = ['booked', 'arrived'].includes(b.status);
      const missed = db.bookings.filter(x => x.shopId === s.id && x.phone && x.phone === b.phone && x.status === 'noshow').length;
      return `<div class="card"><div class="row between"><b>${time12(b.start)} · ${esc(b.name)}</b>${tag(b.status)}</div>
      <div class="mut">${esc(barberName(s, b.barberId))} · ${b.services.map(x => esc(x.name)).join(' + ')} · ${money(b.pay ? net(b) : b.total)}${b.pay ? ' · ' + METHODS[b.pay.method] : ''}${missed ? ` · <span class="bad-t">غاب ${missed} مرة قبل كده</span>` : ''}</div>
      ${open ? `<div class="row">${b.status === 'booked' ? `<button class="btn line sm" data-act="status" data-v="arrived" data-id="${esc(b.id)}">وصل</button>` : ''}
       <button class="btn sm" data-act="pay" data-id="${esc(b.id)}">خلّص وحاسب</button>
       <button class="btn line sm" data-act="status" data-v="noshow" data-id="${esc(b.id)}">مجاش</button>
       <button class="btn line sm" data-act="status" data-v="cancelled" data-id="${esc(b.id)}">إلغاء</button>
       ${b.phone ? `<a class="btn line sm" target="_blank" rel="noopener" href="https://wa.me/${COUNTRY.dial}${esc(b.phone.slice(1))}?text=${encodeURIComponent(`أهلاً ${b.name}، بنفكرك بميعادك ${dayName(b.date)} الساعة ${time12(b.start)} في ${s.name}`)}">تذكير واتساب</a>` : ''}</div>` : ''}</div>`;
    }).join('') : '<div class="card">مفيش حجوزات في اليوم ده.</div>'}`;
  },
  close(s) {
    const d = ov.date, l = ledger(s.id, d, d), c = db.closes[closeKey(s.id, d)], locked = c?.locked;
    const prev = Object.entries(db.closes).filter(([k, v]) => k.startsWith(s.id + '|') && k < closeKey(s.id, d) && v.locked).sort().pop();
    const opening = c?.opening ?? prev?.[1].counted ?? 0;
    const expected = opening + l.cashIn - l.cashOut;
    const pending = db.bookings.filter(b => b.shopId === s.id && b.date === d && ['booked', 'arrived'].includes(b.status)).length;
    const history = Object.entries(db.closes).filter(([k]) => k.startsWith(s.id + '|')).sort().reverse().slice(0, 30);
    return `${datePick('date', 'يوم التقفيل')}
    <div class="stats">${stat('خدمات', money(l.services))}${stat('منتجات', money(l.products))}${stat('بقشيش', money(l.tips))}${stat('خصومات', money(l.discounts))}</div>
    <div class="card"><h3>التحصيل حسب طريقة الدفع</h3>${table(['الطريقة', 'المبلغ'], Object.entries(l.methods).map(([k, v]) => [METHODS[k], money(v)]))}</div>
    <div class="card"><h3>درج الكاش</h3>${table(['البند', 'المبلغ'], [['رصيد أول اليوم', money(opening)], ['+ كاش داخل', money(l.cashIn)], ['− مصروفات', money(l.expenses)], ['− سلف', money(l.advances)], ['− مستحقات مصروفة', money(l.payouts)], ['<b>المفروض في الدرج</b>', `<b>${money(expected)}</b>`]])}
    ${locked ? `<p>✓ اليوم مقفول. المعدود: <b>${money(c.counted)}</b> · الفرق: <b class="${c.diff < 0 ? 'bad-t' : 'good'}">${money(c.diff)}</b> ${esc(c.note)}</p>
      <button class="btn line sm" data-act="reopen">فتح اليوم تاني</button> <button class="btn sm" data-act="print">طباعة</button>` :
      `${pending ? `<p class="bad-t">لسه ${pending} حجز من غير حساب أو حالة.</p>` : ''}${c?.reopened ? `<p class="mut">اليوم اتفتح تاني ${c.reopened} مرة.</p>` : ''}
      <form data-form="close"><label>رصيد أول اليوم (فكة)<input name="opening" inputmode="decimal" value="${opening}" required></label>
      <label>الكاش اللي عدّيته فعلاً<input name="counted" inputmode="decimal" required></label>
      <label>ملاحظة<input name="note" maxlength="100"></label><button class="btn">قفّل اليوم</button></form>`}</div>
    <div class="card"><h3>سجل التقفيلات</h3>${table(['اليوم', 'المعدود', 'العجز / الزيادة'], history.filter(([, v]) => v.locked).map(([k, v]) => [k.split('|')[1], money(v.counted), `<span class="${v.diff < 0 ? 'bad-t' : 'good'}">${money(v.diff)}</span>`]))}</div>`;
  },
  barbers(s) {
    const rows = barberStatement(s, ov.from, ov.to);
    return `${range()}<div class="card">${table(['الحلاق', 'زباين', 'إيراد', 'نسبة', 'العمولة', 'بقشيش', 'سلف', 'اتصرف', 'الباقي له'],
      rows.map(r => [esc(r.barber.name), r.clients, money(r.revenue), r.barber.commission + '%', money(r.commission), money(r.tips), money(r.advances), money(r.payouts), `<b class="${r.due < 0 ? 'bad-t' : ''}">${money(r.due)}</b>`]))}
      <p class="mut">الباقي = العمولة + البقشيش − السلف − اللي اتصرف، في الفترة المختارة. لو الرقم بالسالب يبقى الحلاق واخد أكتر من مستحقه.</p>
      <div class="row"><button class="btn sm" data-act="print">طباعة</button><button class="btn line sm" data-act="csv">تصدير Excel (CSV)</button></div></div>`;
  },
  money(s, today) {
    const l = ledger(s.id, ov.from, ov.to);
    return `<div class="card"><h3>تسجيل حركة من الدرج (${today})</h3><form data-form="move">
      <label>النوع<select name="type">${Object.entries(MOVES).map(([k, v]) => opt(k, v)).join('')}</select></label>
      <label>الحلاق (للسلف والمستحقات)<select name="barber">${barberOptions(s)}</select></label>
      <label>المبلغ<input name="amount" inputmode="decimal" required></label><label>البيان<input name="note" maxlength="80" placeholder="كهربا، أمواس..."></label>
      <button class="btn">سجّل</button></form></div>${range()}
      <div class="card">${table(['اليوم', 'النوع', 'البيان', 'المبلغ'], l.moves.slice().reverse().map(m => [m.date, MOVES[m.type], esc([m.type === 'expense' ? '' : barberName(s, m.barberId), m.note].filter(Boolean).join(' · ')), money(m.amount)]))}</div>`;
  },
  stock(s) {
    const list = db.products.filter(p => p.shopId === s.id);
    return `<div class="card">${table(['المنتج', 'السعر', 'التكلفة', 'الرصيد', ''], list.map(p => [esc(p.name), money(p.price), money(p.cost), p.qty < 3 ? `<b class="bad-t">${p.qty} ⚠</b>` : p.qty,
      `<button class="btn sm" data-act="sell" data-id="${esc(p.id)}">بيع</button> <button class="btn line sm" data-act="count" data-id="${esc(p.id)}">جرد</button>`]))}</div>
    <div class="card"><h3>منتج جديد / توريد</h3><form data-form="product"><label>الاسم (لو موجود هيزود الرصيد)<input name="name" required maxlength="40"></label>
      <label>سعر البيع<input name="price" inputmode="decimal" required></label><label>سعر الشرا<input name="cost" inputmode="decimal" required></label><label>الكمية<input name="qty" inputmode="numeric" required></label><button class="btn">حفظ</button></form></div>
    <div class="card"><h3>نتايج الجرد</h3>${table(['اليوم', 'المنتج', 'على السيستم', 'الفعلي', 'الفرق'], (s.counts || []).slice(-20).reverse().map(c => [c.date, esc(c.name), c.system, c.counted, `<span class="${c.counted < c.system ? 'bad-t' : 'good'}">${c.counted - c.system}</span>`]))}</div>`;
  },
  clients(s) {
    const map = {};
    db.bookings.filter(b => b.shopId === s.id && b.phone).forEach(b => {
      const c = map[b.phone] ||= { name: b.name, phone: b.phone, visits: 0, spent: 0, missed: 0, last: '' };
      c.name = b.name;
      if (b.status === 'done') { c.visits++; c.spent += net(b); if (b.date > c.last) c.last = b.date; }
      if (b.status === 'noshow') c.missed++;
    });
    return `<div class="card">${table(['العميل', 'الموبايل', 'زيارات', 'صرف', 'غياب', 'آخر زيارة'], Object.values(map).sort((a, b) => b.spent - a.spent).map(c => [esc(c.name), `<span dir="ltr">${esc(c.phone)}</span>`, c.visits, money(c.spent), c.missed, c.last || '-']))}</div>`;
  },
  reports(s) {
    const l = ledger(s.id, ov.from, ov.to);
    const commission = sum(barberStatement(s, ov.from, ov.to), r => r.commission);
    const profit = l.services + l.products - l.productCost - l.expenses - commission;
    const days = {}, svc = {};
    l.paid.forEach(b => { days[b.pay.date] = (days[b.pay.date] || 0) + net(b); b.services.forEach(x => svc[x.name] = (svc[x.name] || 0) + 1); });
    l.sales.forEach(x => days[x.date] = (days[x.date] || 0) + x.amount);
    const max = Math.max(1, ...Object.values(days));
    return `${range()}<div class="stats">${stat('الإيراد', money(l.services + l.products))}${stat('عمولات', money(commission))}${stat('مصروفات', money(l.expenses))}${stat('صافي ربح المحل', money(profit), profit < 0 ? 'bad-t' : 'good')}${stat('متوسط الفاتورة', money(l.paid.length ? l.services / l.paid.length : 0))}</div>
    <div class="card"><h3>الإيراد اليومي</h3>${table(['اليوم', 'المبلغ', ''], Object.keys(days).sort().map(d => [d, money(days[d]), `<div class="bar" style="width:${Math.round(days[d] / max * 180)}px"></div>`]))}</div>
    <div class="card"><h3>أكتر الخدمات طلباً</h3>${table(['الخدمة', 'المرات'], Object.entries(svc).sort((a, b) => b[1] - a[1]).map(([k, v]) => [esc(k), v]))}</div>`;
  },
  settings(s) {
    const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    return `<div class="card"><h3>لينك الحجز بتاع محلك</h3><p class="mut">حطه في بايو إنستجرام وفيسبوك وحالة الواتساب.</p><button class="btn" data-act="share" data-id="${esc(s.id)}">انسخ / شارك اللينك</button></div>
    <div class="card"><h3>المواعيد</h3><form data-form="hours"><div class="filters"><label>بيفتح<input type="time" name="open" value="${esc(s.open)}" required></label><label>بيقفل<input type="time" name="close" value="${esc(s.close)}" required></label></div>
      <p>أيام الإجازة</p><div class="row">${days.map((d, i) => `<label><input type="checkbox" name="off" value="${i}" style="width:auto" ${s.offDays.includes(i) ? 'checked' : ''}> ${d}</label>`).join('')}</div><button class="btn">حفظ</button></form></div>
    <div class="card"><h3>الخدمات والأسعار</h3>${table(['الخدمة', 'دقايق', 'السعر', ''], s.services.map(x => [esc(x.name), x.dur, money(x.price), `<button class="btn line sm" data-act="del-svc" data-id="${esc(x.id)}">حذف</button>`]))}
      <form data-form="service"><div class="filters"><input name="name" placeholder="اسم الخدمة (لو موجودة هتتعدل)" required maxlength="40"><input name="dur" inputmode="numeric" placeholder="المدة بالدقايق" required><input name="price" inputmode="decimal" placeholder="السعر" required></div><p><button class="btn">حفظ الخدمة</button></p></form></div>
    <div class="card"><h3>الحلاقين</h3>${table(['الاسم', 'النسبة', 'الحالة', ''], s.barbers.map(b => [esc(b.name), b.commission + '%', b.active ? 'شغال' : 'موقوف', `<button class="btn line sm" data-act="toggle-barber" data-id="${esc(b.id)}">${b.active ? 'إيقاف' : 'تشغيل'}</button>`]))}
      <form data-form="barber"><div class="filters"><input name="name" placeholder="اسم الحلاق (لو موجود تتعدل نسبته)" required maxlength="30"><input name="commission" inputmode="numeric" placeholder="النسبة %" required></div><p><button class="btn">حفظ الحلاق</button></p></form></div>
    <div class="card"><h3>نسخة احتياطية</h3><p class="mut">بتشمل كل بيانات الموقع على الجهاز ده. خليها في مكان أمين عشان فيها أرقام العملاء.</p><div class="row"><button class="btn sm" data-act="backup">تنزيل نسخة</button><label>استرجاع<input type="file" accept=".json" data-on="restore"></label></div></div>`;
  }
};

/* ---------- أفعال اللوحة ---------- */
const mineBooking = id => db.bookings.find(b => b.id === id && b.shopId === me()?.id);
const locked = (s, d) => { if (isClosed(s.id, d)) { toast('اليوم ده مقفول، افتحه من التقفيل الأول'); return true; } return false; };
const done = msg => { save(); closeModal(); render(true); if (msg) toast(msg); };

ACT.status = el => {
  const b = mineBooking(el.dataset.id);
  if (!b || (el.dataset.v === 'cancelled' && !confirm('تلغي الحجز؟'))) return;
  b.status = el.dataset.v; done();
};
ACT.pay = el => {
  const b = mineBooking(el.dataset.id);
  modal(`<h3>حساب ${esc(b.name)}: ${money(b.total)}</h3><form data-form="pay" data-id="${esc(b.id)}"><label>طريقة الدفع<select name="method">${methodOptions()}</select></label>
   <label>خصم<input name="discount" inputmode="decimal" value="0"></label><label>بقشيش<input name="tip" inputmode="decimal" value="0"></label><button class="btn acc">تم الدفع</button></form>`);
};
FORM.pay = f => {
  const s = me(), b = mineBooking(f.dataset.id), today = bizToday(s);
  const discount = num(f.discount.value), tip = num(f.tip.value);
  if (!(discount <= b.total) || Number.isNaN(tip)) return toast('راجع الأرقام');
  if (!['booked', 'arrived'].includes(b.status) || locked(s, today)) return;
  b.status = 'done';
  b.pay = { method: f.method.value, discount, tip, date: today, commission: s.barbers.find(x => x.id === b.barberId)?.commission || 0 };
  done('اتسجل الحساب');
};
ACT.walkin = () => {
  const s = me();
  modal(`<h3>زبون من الشارع</h3><form data-form="walkin"><label>الاسم<input name="name" placeholder="اختياري" maxlength="40"></label><label>الموبايل<input name="phone" inputmode="tel" placeholder="اختياري" dir="ltr"></label>
   <label>الحلاق<select name="barber">${barberOptions(s)}</select></label>${s.services.map(x => `<label class="check"><span><input type="checkbox" name="svc" value="${esc(x.id)}">${esc(x.name)}</span><b>${money(x.price)}</b></label>`).join('')}<button class="btn acc">ضيفه دلوقتي</button></form>`);
};
FORM.walkin = f => {
  const s = me(), ids = [...f.querySelectorAll('[name=svc]:checked')].map(x => x.value), sv = s.services.filter(x => ids.includes(x.id));
  if (!sv.length || !f.barber.value) return toast('اختار خدمة وحلاق');
  const phone = normPhone(f.phone.value);
  if (phone && !COUNTRY.phone.test(phone)) return toast('رقم الموبايل مش صحيح');
  const date = bizToday(s), n = now(), start = n.min + (n.date > date ? 1440 : 0), dur = sum(sv, x => x.dur);
  if (!barberFree(s.id, f.barber.value, date, start, dur) && !confirm('الحلاق عنده ميعاد في الوقت ده. تضيف برضه؟')) return;
  db.bookings.push({ id: uid(), code: uid().slice(-5).toUpperCase(), shopId: s.id, barberId: f.barber.value, date, start, dur, services: sv.map(x => ({ ...x })), total: sum(sv, x => x.price), name: f.elements.name.value.trim() || 'زبون', phone, status: 'arrived', source: 'walkin' });
  ov.date = date; done('اتضاف');
};
FORM.close = f => {
  const s = me(), d = ov.date, l = ledger(s.id, d, d), opening = num(f.opening.value), counted = num(f.counted.value);
  if (Number.isNaN(opening) || Number.isNaN(counted)) return toast('راجع الأرقام');
  if (d > bizToday(s)) return toast('مينفعش تقفل يوم لسه مجاش');
  const diff = Math.round((counted - (opening + l.cashIn - l.cashOut)) * 100) / 100;
  db.closes[closeKey(s.id, d)] = { ...db.closes[closeKey(s.id, d)], opening, counted, diff, note: f.note.value.trim(), locked: true };
  done('اليوم اتقفل');
};
ACT.reopen = () => {
  if (!confirm('تفتح اليوم تاني؟ هيتسجل إنه اتفتح.')) return;
  const c = db.closes[closeKey(me().id, ov.date)]; c.locked = false; c.reopened = (c.reopened || 0) + 1; done();
};
FORM.move = f => {
  const s = me(), date = bizToday(s), amount = num(f.amount.value), type = f.type.value;
  if (!(amount > 0)) return toast('اكتب المبلغ');
  if (type !== 'expense' && !f.barber.value) return toast('اختار الحلاق');
  if (locked(s, date)) return;
  db.moves.push({ id: uid(), shopId: s.id, date, type, amount, barberId: type === 'expense' ? '' : f.barber.value, note: f.note.value.trim() });
  done('اتسجل');
};
const mineProduct = id => db.products.find(p => p.id === id && p.shopId === me()?.id);
ACT.sell = el => {
  const p = mineProduct(el.dataset.id);
  modal(`<h3>بيع ${esc(p.name)}</h3><form data-form="sell" data-id="${esc(p.id)}"><label>الكمية<input name="qty" inputmode="numeric" value="1"></label><label>طريقة الدفع<select name="method">${methodOptions()}</select></label><button class="btn acc">تم</button></form>`);
};
FORM.sell = f => {
  const s = me(), p = mineProduct(f.dataset.id), qty = num(f.qty.value), date = bizToday(s);
  if (!Number.isInteger(qty) || qty < 1 || qty > p.qty) return toast('الكمية مش متاحة');
  if (locked(s, date)) return;
  p.qty -= qty; db.sales.push({ id: uid(), shopId: s.id, productId: p.id, qty, amount: qty * p.price, cost: qty * p.cost, method: f.method.value, date });
  done('اتباع');
};
ACT.count = el => {
  const p = mineProduct(el.dataset.id);
  modal(`<h3>جرد ${esc(p.name)}</h3><p>على السيستم: ${p.qty}</p><form data-form="count" data-id="${esc(p.id)}"><label>العدد الفعلي على الرف<input name="qty" inputmode="numeric" required></label><button class="btn acc">سجّل الجرد</button></form>`);
};
FORM.count = f => {
  const s = me(), p = mineProduct(f.dataset.id), counted = num(f.qty.value);
  if (!Number.isInteger(counted)) return toast('اكتب عدد صحيح');
  (s.counts ||= []).push({ date: bizToday(s), name: p.name, system: p.qty, counted }); p.qty = counted; done('اتسجل الجرد');
};
FORM.product = f => {
  const s = me(), name = f.elements.name.value.trim(), price = num(f.price.value), cost = num(f.cost.value), qty = num(f.qty.value);
  if (!name || [price, cost].some(Number.isNaN) || !Number.isInteger(qty)) return toast('راجع البيانات');
  const p = db.products.find(x => x.shopId === s.id && x.name === name);
  if (p) Object.assign(p, { price, cost, qty: p.qty + qty }); else db.products.push({ id: uid(), shopId: s.id, name, price, cost, qty });
  done('اتحفظ');
};
FORM.hours = f => {
  const offDays = [...f.querySelectorAll('[name=off]:checked')].map(x => +x.value);
  if (offDays.length === 7) return toast('لازم يوم شغل واحد على الأقل');
  Object.assign(me(), { open: f.elements.open.value, close: f.elements.close.value, offDays }); done('اتحفظ');
};
FORM.service = f => {
  const s = me(), name = f.elements.name.value.trim(), dur = num(f.dur.value), price = num(f.price.value);
  if (!name || !Number.isInteger(dur) || dur < 5 || dur > 480 || Number.isNaN(price)) return toast('راجع المدة والسعر');
  const x = s.services.find(v => v.name === name);
  if (x) Object.assign(x, { dur, price }); else s.services.push({ id: uid(), name, dur, price });
  done('اتحفظت');
};
ACT['del-svc'] = el => { if (!confirm('تحذف الخدمة؟')) return; const s = me(); s.services = s.services.filter(x => x.id !== el.dataset.id); done(); };
FORM.barber = f => {
  const s = me(), name = f.elements.name.value.trim(), commission = num(f.commission.value);
  if (!name || !(commission <= 100)) return toast('النسبة من 0 لـ 100');
  const b = s.barbers.find(v => v.name === name);
  if (b) b.commission = commission; else s.barbers.push({ id: uid(), name, commission, active: true });
  done('اتحفظ');
};
ACT['toggle-barber'] = el => { const b = me().barbers.find(x => x.id === el.dataset.id); b.active = !b.active; done(); };
ACT.print = () => print();
ACT.csv = () => {
  const cell = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [['الحلاق', 'زباين', 'إيراد', 'عمولة', 'بقشيش', 'سلف', 'اتصرف', 'الباقي'],
    ...barberStatement(me(), ov.from, ov.to).map(r => [r.barber.name, r.clients, r.revenue, r.commission, r.tips, r.advances, r.payouts, r.due])];
  download(`barbers-${ov.from}-${ov.to}.csv`, '\ufeff' + rows.map(r => r.map(v => typeof v === 'number' ? v : cell(v)).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
};
ACT.backup = () => download(`miaadak-backup-${now().date}.json`, JSON.stringify(db), 'application/json');
document.addEventListener('change', async e => {
  if (e.target.dataset.on !== 'restore' || !e.target.files[0]) return;
  try {
    const d = JSON.parse(await e.target.files[0].text());
    if (!validDb(d)) throw new Error('bad');
    if (!confirm('هيتم استبدال كل البيانات الحالية. متأكد؟')) return;
    db = d; save(); sessionStorage.removeItem('miaadak.owner'); render(); toast('تم الاسترجاع');
  } catch (err) { toast('الملف مش صالح'); }
});
