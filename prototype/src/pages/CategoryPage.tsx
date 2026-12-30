import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState, type FormEvent } from 'react';
import { BookCover } from '../components/Book';
import { Journal, ListingCard, PageTitle } from '../components/ui';
import { ITEMS, priceOf, type Category } from '../data';
import { T } from '../i18n';
import { useApp } from '../state';
import { today, addDays, rememberSearch, recallSearch } from '../search';

export function CategoryPage({ cat }: { cat: Category }) {
  const { tx, money } = useApp();
  const all = useMemo(() => ITEMS.filter(i => i.cat === cat.id), [cat.id]);
  const ceiling = Math.max(...all.map(priceOf));
  const [values, setValues] = useState<Record<string, string>>(() => ({ start: addDays(today(), 7), end: addDays(today(), 10), time: '18:00', pax: '2', guests: '2', players: '4', age: '28', ...recallSearch(cat.id) }));
  const [sort, setSort] = useState<'recommended' | 'cheapest' | 'rated'>('recommended');
  const [max, setMax] = useState(ceiling);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const shown = all
    .filter(i => priceOf(i) <= max)
    .sort((a, b) => (sort === 'cheapest' ? priceOf(a) - priceOf(b) : sort === 'rated' ? b.rating - a.rating : 0));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (values.end && cat.fields.some(f => f.id === 'end') && values.end <= values.start) return setError(tx(T.badDate));
    setError('');
    rememberSearch(cat.id, values);
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 500);
  };

  return (
    <>
      <PageTitle sub={tx(cat.tagline)}>{tx(cat.title)}</PageTitle>
      <Journal
        left={
          <>
            <BookCover cat={cat} className="mx-auto mb-5 hidden w-40 lg:block" />
            <h2 className="mb-3 text-2xl">{tx(T.searchTitle)}</h2>
            <form onSubmit={submit} className="grid grid-cols-2 gap-3" noValidate>
              {cat.fields.map(f => (
                <label key={f.id} className={f.type === 'text' ? 'col-span-2' : ''}>
                  <span className="label">{tx(f.label)}</span>
                  {f.type === 'select' ? (
                    <select className="field" value={values[f.id] ?? (f.id === 'to' ? f.options![2][0] : f.options![0][0])} onChange={e => setValues({ ...values, [f.id]: e.target.value })}>
                      {f.options!.map(o => <option key={o[0]} value={o[0]}>{tx(o)}</option>)}
                    </select>
                  ) : (
                    <input className="field" type={f.type} min={f.type === 'date' ? (f.id === 'end' ? values.start : today()) : f.type === 'number' ? 1 : undefined} max={f.type === 'number' ? 99 : undefined} value={values[f.id] ?? ''} onChange={e => setValues({ ...values, [f.id]: e.target.value })} />
                  )}
                </label>
              ))}
              {error && <p role="alert" className="col-span-2 text-sm font-semibold text-burgundy">{error}</p>}
              <button type="submit" className="btn-gold col-span-2">{tx(T.search)}</button>
            </form>
          </>
        }
        right={
          <div id="results" className="scroll-mt-20">
            <h2 className="text-2xl">{tx(T.results)} <span className="font-type text-sm">({shown.length})</span></h2>
            <p className="text-xs text-library">{tx(T.demoResults)}</p>
            <div className="my-3 grid grid-cols-2 gap-3">
              <label>
                <span className="label">{tx(T.sort)}</span>
                <select className="field" value={sort} onChange={e => setSort(e.target.value as typeof sort)}>
                  <option value="recommended">{tx(T.recommended)}</option>
                  <option value="cheapest">{tx(T.cheapest)}</option>
                  <option value="rated">{tx(T.rated)}</option>
                </select>
              </label>
              <label>
                <span className="label">{tx(T.maxPrice)}: {money(max)}</span>
                <input type="range" className="mt-3 w-full accent-library" min={0} max={ceiling} step={10} value={max} onChange={e => setMax(Number(e.target.value))} />
              </label>
            </div>
            <div aria-live="polite" aria-busy={loading} className="grid gap-3">
              {loading ? (
                [0, 1, 2].map(i => <motion.div key={i} className="h-32 rounded-sm bg-library/15" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: i * 0.15 }} />)
              ) : (
                <AnimatePresence>{shown.map(i => <ListingCard key={i.id} item={i} />)}</AnimatePresence>
              )}
              {!loading && !shown.length && <p className="py-6 text-center font-type text-sm">{tx(T.noResults)}</p>}
            </div>
          </div>
        }
      />
    </>
  );
}
