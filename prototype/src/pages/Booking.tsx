import { motion } from 'framer-motion';
import { useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { PHOTOS } from '../art';
import { Empty, Favorite, Journal, PageTitle, Plate } from '../components/ui';
import { categoryOf, itemOf, priceOf, type Item } from '../data';
import { T } from '../i18n';
import { go } from '../router';
import { addDays, nightsBetween, recallSearch, today } from '../search';
import { useApp } from '../state';

/** Turns the remembered search into quantity, date and a readable summary. */
function useTrip(item: Item) {
  const { tx } = useApp();
  const cat = categoryOf(item.cat)!;
  const values = recallSearch(cat.id);
  const date = values.start ?? addDays(today(), 7);
  const qty = cat.nights ? nightsBetween(date, values.end ?? addDays(date, 3)) : Number(cat.qtyField ? values[cat.qtyField] || 2 : 1);
  const details = cat.fields.filter(f => values[f.id] && f.id !== 'start').map(f => {
    const option = f.options?.find(o => o[0] === values[f.id]);
    return `${tx(f.label)}: ${option ? tx(option) : values[f.id]}`;
  });
  return { cat, date, qty: Math.max(1, qty), details };
}

export function Details({ item }: { item: Item }) {
  const { tx, money, setDraft } = useApp();
  const { cat, date, qty, details } = useTrip(item);
  const [day, setDay] = useState(date);
  const reserve = () => { setDraft({ itemId: item.id, date: day, qty, details }); go('/checkout'); };
  return (
    <>
      <button type="button" className="btn-line mb-4" onClick={() => go(`/category/${item.cat}`)}>{tx(T.back)}</button>
      <Journal
        left={<Plate item={item} className="aspect-[4/5] w-full rounded-sm" />}
        right={
          <>
            <div className="flex items-start gap-3">
              <h1 className="flex-1 text-3xl sm:text-4xl">{tx(item.title)}</h1>
              <Favorite id={item.id} />
            </div>
            <p className="font-type text-sm text-library">{tx(item.place)} · ★ {item.rating} · {tx(T.demoTag)}</p>
            <p className="mt-4 text-lg leading-relaxed">{tx(item.blurb)}</p>
            <h2 className="mt-5 text-2xl">{tx(T.includes)}</h2>
            <ul className="mt-2 space-y-1">{item.includes.map(i => <li key={i[0]}>❧ {tx(i)}</li>)}</ul>
            <div className="mt-6 flex flex-wrap items-end gap-4 border-t border-library/25 pt-4">
              <label>
                <span className="label">{tx(T.date)}</span>
                <input type="date" className="field" min={today()} value={day} onChange={e => setDay(e.target.value || date)} />
              </label>
              <p className="flex-1"><strong className="font-display text-3xl">{money(priceOf(item))}</strong> <span className="text-sm">{tx(cat.unit)}</span></p>
              <button type="button" className="btn-gold" onClick={reserve}>{tx(T.reserve)}</button>
            </div>
          </>
        }
      />
    </>
  );
}

function Summary() {
  const { draft, tx, money } = useApp();
  const item = itemOf(draft!.itemId)!;
  const cat = categoryOf(item.cat)!;
  return (
    <>
      <Plate item={item} className="mb-4 h-32 rounded-sm" />
      <h2 className="text-2xl">{tx(item.title)}</h2>
      <p className="font-type text-sm">{tx(T.date)}: {draft!.date}</p>
      <ul className="mt-1 text-sm text-library">{draft!.details.map(d => <li key={d}>{d}</li>)}</ul>
      <dl className="mt-4 border-t border-library/25 pt-3">
        <div className="flex justify-between text-sm"><dt>{money(priceOf(item))} · {tx(cat.unit)}</dt><dd>× {draft!.qty}</dd></div>
        <div className="mt-1 flex justify-between font-display text-2xl font-bold"><dt>{tx(T.total)}</dt><dd>{money(priceOf(item) * draft!.qty)}</dd></div>
      </dl>
    </>
  );
}

export function Checkout() {
  const { draft, setDraft, profile, tx } = useApp();
  const [form, setForm] = useState({ name: draft?.name ?? profile.name, phone: draft?.phone ?? profile.phone, email: draft?.email ?? '', requests: draft?.requests ?? '' });
  const [tried, setTried] = useState(false);
  if (!draft) return <Empty>{tx(T.emptyBookings)}</Empty>;
  const errors = { name: form.name.trim() ? '' : tx(T.required), phone: form.phone.replace(/\D/g, '').length >= 8 ? '' : tx(T.badPhone) };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    const bad = Object.entries(errors).find(([, v]) => v);
    if (bad) return document.getElementById(`f-${bad[0]}`)?.focus();
    setDraft({ ...draft, ...form });
    go('/payment');
  };
  const input = (id: 'name' | 'phone' | 'email', label: string, type: string, auto: string) => {
    const error = tried && id !== 'email' ? errors[id] : '';
    return (
      <div>
        <label className="label" htmlFor={`f-${id}`}>{label}</label>
        <input id={`f-${id}`} className="field" type={type} autoComplete={auto} value={form[id]} aria-invalid={!!error} aria-describedby={error ? `e-${id}` : undefined} onChange={e => setForm({ ...form, [id]: e.target.value })} />
        {error && <p id={`e-${id}`} className="mt-1 text-sm font-semibold text-burgundy">{error}</p>}
      </div>
    );
  };
  return (
    <>
      <PageTitle>{tx(T.checkout)}</PageTitle>
      <Journal
        left={<Summary />}
        right={
          <form onSubmit={submit} noValidate className="grid gap-3">
            {input('name', tx(T.name), 'text', 'name')}
            {input('phone', tx(T.phone), 'tel', 'tel')}
            {input('email', tx(T.email), 'email', 'email')}
            <div>
              <label className="label" htmlFor="f-req">{tx(T.requests)}</label>
              <textarea id="f-req" className="field min-h-24" value={form.requests} onChange={e => setForm({ ...form, requests: e.target.value })} />
            </div>
            <button type="submit" className="btn-gold">{tx(T.continue)}</button>
          </form>
        }
      />
    </>
  );
}

export function Payment() {
  const { draft, setDraft, addBooking, tx } = useApp();
  if (!draft?.name) return <Empty>{tx(T.emptyBookings)}</Empty>;
  const confirm = () => {
    const item = itemOf(draft.itemId)!;
    const ref = `DEMO-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    addBooking({ ref, itemId: item.id, date: draft.date, qty: draft.qty, total: priceOf(item) * draft.qty, name: draft.name!, details: draft.details });
    setDraft(null);
    go(`/confirmation/${ref}`);
  };
  return (
    <>
      <PageTitle sub={tx(T.payNote)}>{tx(T.payment)}</PageTitle>
      <Journal
        left={<Summary />}
        right={
          <>
            <fieldset className="grid gap-3">
              <legend className="label mb-2">{tx(T.payment)}</legend>
              <label className="flex min-h-14 items-center gap-3 rounded-sm border-2 border-library bg-ivory px-4">
                <input type="radio" name="pay" defaultChecked className="accent-library" /> <span className="font-semibold">{tx(T.payVenue)}</span>
              </label>
              <label className="flex min-h-14 items-center gap-3 rounded-sm border border-library/30 px-4 opacity-60">
                <input type="radio" name="pay" disabled /> <span>{tx(T.payCard)}<small className="block">{tx(T.notConnected)}</small></span>
              </label>
            </fieldset>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className="btn-ink" onClick={() => go('/checkout')}>{tx(T.back)}</button>
              <button type="button" className="btn-gold flex-1" onClick={confirm}>{tx(T.confirm)}</button>
            </div>
          </>
        }
      />
    </>
  );
}

export function Confirmation({ reference }: { reference: string }) {
  const { bookings, tx, money } = useApp();
  const [qr, setQr] = useState('');
  const booking = bookings.find(b => b.ref === reference);
  useEffect(() => { QRCode.toString(`BOOKVO DEMONSTRATION ${reference} - not a real reservation`, { type: 'svg', margin: 0, color: { dark: '#1B1A17', light: '#0000' } }).then(setQr); }, [reference]);
  if (!booking) return <Empty>{tx(T.emptyBookings)}</Empty>;
  const item = itemOf(booking.itemId)!;
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle sub={tx(T.notReal)}>{tx(T.confirmed)}</PageTitle>
      <img src={PHOTOS.openbook} alt="" className="mb-5 aspect-[5/2] w-full rounded-md border border-gold object-cover" />
      <motion.article className="paper relative grid overflow-hidden rounded-md shadow-page sm:grid-cols-[1fr_13rem]" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <div className="p-6">
          <p className="font-type text-xs">BOOKVO · بوك فو</p>
          <h2 className="mt-1 text-3xl">{tx(item.title)}</h2>
          <p className="text-sm text-library">{tx(item.place)}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 font-type text-sm">
            <div><dt className="label">{tx(T.date)}</dt><dd>{booking.date}</dd></div>
            <div><dt className="label">{tx(T.guest)}</dt><dd className="break-words">{booking.name}</dd></div>
            <div><dt className="label">{tx(T.reference)}</dt><dd dir="ltr">{booking.ref}</dd></div>
            <div><dt className="label">{tx(T.total)}</dt><dd>{money(booking.total)}</dd></div>
          </dl>
        </div>
        <div className="flex flex-col items-center justify-center gap-2 border-t-2 border-dashed border-library/40 p-5 sm:border-s-2 sm:border-t-0">
          <div className="w-32" role="img" aria-label="QR: demonstration only" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="text-center text-[11px]">{tx(T.notReal)}</p>
        </div>
        <motion.span className="pointer-events-none absolute end-4 top-4 -rotate-12 rounded-full border-4 border-double border-burgundy px-4 py-3 font-type text-lg font-bold text-burgundy sm:end-52" initial={{ scale: 2.6, opacity: 0 }} animate={{ scale: 1, opacity: 0.85 }} transition={{ delay: 0.45, type: 'spring', stiffness: 380, damping: 18 }}>
          {tx(T.stamp)}
        </motion.span>
      </motion.article>
      <button type="button" className="btn-gold mt-5" onClick={() => go('/bookings')}>{tx(T.bookings)}</button>
    </div>
  );
}
