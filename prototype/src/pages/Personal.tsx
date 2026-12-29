import { useState, type FormEvent } from 'react';
import { Empty, ListingCard, PageTitle, Plate } from '../components/ui';
import { ITEMS, itemOf } from '../data';
import { T, type Text } from '../i18n';
import { go } from '../router';
import { useApp } from '../state';

const Grid = ({ ids }: { ids: string[] }) => (
  <div className="paper grid gap-3 rounded-lg p-3 shadow-page sm:p-5 lg:grid-cols-2">{ids.map(id => <ListingCard key={id} item={itemOf(id)!} />)}</div>
);

export function Bookings() {
  const { bookings, removeBooking, tx, money } = useApp();
  return (
    <>
      <PageTitle sub={tx(T.notReal)}>{tx(T.bookings)}</PageTitle>
      {!bookings.length ? <Empty>{tx(T.emptyBookings)}</Empty> : (
        <ol className="paper space-y-3 rounded-lg p-3 shadow-page sm:p-5">
          {bookings.map((b, i) => {
            const item = itemOf(b.itemId)!;
            return (
              <li key={b.ref} className="grid grid-cols-[5rem_1fr] gap-3 border-b border-dashed border-library/40 pb-3 last:border-0 last:pb-0">
                <Plate item={item} className="h-24 rounded-sm" />
                <div>
                  <p className="font-type text-xs">№ {bookings.length - i} · {b.date} · <span dir="ltr">{b.ref}</span></p>
                  <h2 className="text-xl">{tx(item.title)}</h2>
                  <p className="text-sm">{money(b.total)}</p>
                  <div className="mt-2 flex gap-2">
                    <button type="button" className="btn-ink" onClick={() => go(`/confirmation/${b.ref}`)}>{tx(T.view)}</button>
                    <button type="button" className="btn-ink" onClick={() => removeBooking(b.ref)}>{tx(T.cancel)}</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

export function Favorites() {
  const { favorites, tx } = useApp();
  return (
    <>
      <PageTitle>{tx(T.favorites)}</PageTitle>
      {favorites.length ? <Grid ids={favorites.filter(itemOf)} /> : <Empty>{tx(T.emptyFav)}</Empty>}
    </>
  );
}

export function Offers() {
  const { tx } = useApp();
  return (
    <>
      <PageTitle sub={tx(T.offersSub)}>{tx(T.offers)}</PageTitle>
      <Grid ids={ITEMS.filter(i => i.offer).sort((a, b) => b.offer! - a.offer!).map(i => i.id)} />
    </>
  );
}

export function Profile() {
  const { profile, setProfile, tx } = useApp();
  const [form, setForm] = useState(profile);
  const [saved, setSaved] = useState(false);
  const submit = (e: FormEvent) => { e.preventDefault(); setProfile(form); setSaved(true); };
  return (
    <>
      <PageTitle sub={tx(T.saved)}>{tx(T.profile)}</PageTitle>
      <form onSubmit={submit} className="paper grid max-w-md gap-3 rounded-lg p-5 shadow-page">
        <label><span className="label">{tx(T.name)}</span><input className="field" autoComplete="name" value={form.name} onChange={e => { setForm({ ...form, name: e.target.value }); setSaved(false); }} /></label>
        <label><span className="label">{tx(T.phone)}</span><input className="field" type="tel" autoComplete="tel" value={form.phone} onChange={e => { setForm({ ...form, phone: e.target.value }); setSaved(false); }} /></label>
        <button type="submit" className="btn-gold">{tx(T.save)}</button>
        <p role="status" className="text-sm">{saved ? `✓ ${tx(T.saved)}` : ''}</p>
      </form>
    </>
  );
}

const FAQ: [Text, Text][] = [
  [['Is this a real booking service?', 'هل دي خدمة حجز حقيقية؟'], ['Not yet. This is a design prototype with invented listings.', 'لسه لأ. ده نموذج تصميم بأماكن متخيلة.']],
  [['Will I be charged?', 'هل هيتخصم مني فلوس؟'], ['No. No payment provider is connected and no card details are requested.', 'لأ. مفيش أي وسيلة دفع متوصلة ومش بنطلب بيانات بطاقة.']],
  [['Where is my data kept?', 'بياناتي بتتحفظ فين؟'], ['Only in this browser, and you can clear it at any time.', 'في المتصفح ده بس، وتقدر تمسحها في أي وقت.']],
];

export function Support() {
  const { tx } = useApp();
  return (
    <>
      <PageTitle>{tx(T.support)}</PageTitle>
      <section className="paper max-w-2xl rounded-lg p-5 shadow-page">
        <h2 className="mb-2 text-2xl">{tx(T.faq)}</h2>
        {FAQ.map(([q, a]) => (
          <details key={q[0]} className="border-b border-library/25 py-3 last:border-0">
            <summary className="cursor-pointer font-semibold">{tx(q)}</summary>
            <p className="mt-2 text-sm">{tx(a)}</p>
          </details>
        ))}
      </section>
    </>
  );
}
