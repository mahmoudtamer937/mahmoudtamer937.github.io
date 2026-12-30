import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { categoryOf, priceOf, type Item } from '../data';
import { T } from '../i18n';
import { go } from '../router';
import { useApp } from '../state';
import { COVERS, SCENES } from '../art';

export function Favorite({ id, className = '' }: { id: string; className?: string }) {
  const { favorites, toggleFavorite, tx } = useApp();
  const on = favorites.includes(id);
  return (
    <button type="button" onClick={() => toggleFavorite(id)} aria-pressed={on} aria-label={tx(on ? T.removeFav : T.addFav)} className={`grid h-11 w-11 place-items-start justify-center ${className}`}>
      <motion.svg viewBox="0 0 20 32" className="h-9 w-6" animate={{ y: on ? 4 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }} aria-hidden="true">
        <path d="M2 0h16v30l-8-7-8 7z" fill={on ? '#8E2F2F' : 'rgba(246,239,227,.9)'} stroke="#B78B57" strokeWidth="1.5" />
      </motion.svg>
    </button>
  );
}

/** An "illustrated plate": engraved artwork on the category's leather colour. */
export function Plate({ item, className = '' }: { item: Item; className?: string }) {
  const cat = categoryOf(item.cat)!;
  const scene = SCENES[item.cat];
  // Sample listings of one category share a photograph; each is framed differently.
  const frame = ['50% 50%', '20% 60%', '80% 45%'][item.id.length % 3];
  return (
    <div className={`leather relative grid place-items-center overflow-hidden ${className}`} style={{ backgroundColor: cat.leather }}>
      <img src={scene ?? COVERS[item.cat]} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: scene ? frame : '50% 45%' }} />
      <span aria-hidden="true" className="absolute inset-2 border border-goldlight/60" />
    </div>
  );
}

export function ListingCard({ item }: { item: Item }) {
  const { tx, money } = useApp();
  const cat = categoryOf(item.cat)!;
  return (
    <motion.article layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative grid grid-cols-[6.5rem_1fr] gap-3 rounded-sm border border-library/25 bg-ivory/70 p-2.5 sm:grid-cols-[8rem_1fr]">
      <Plate item={item} className="h-full min-h-32 rounded-sm" />
      <div className="min-w-0">
        <div className="flex items-start gap-2">
          <h3 className="flex-1 text-xl leading-tight">{tx(item.title)}</h3>
          <Favorite id={item.id} className="-mt-2.5 shrink-0" />
        </div>
        <p className="text-xs text-library">{tx(item.place)} · <span aria-label="rating">★ {item.rating}</span> · {tx(T.demoTag)}</p>
        <p className="mt-1 text-sm leading-snug">{tx(item.blurb)}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
          <p>
            {item.offer && <s className="me-1 text-xs text-library">{money(item.price)}</s>}
            <strong className="font-display text-2xl">{money(priceOf(item))}</strong> <span className="text-xs text-library">{tx(cat.unit)}</span>
          </p>
          <button type="button" className="btn-ink" onClick={() => go(`/item/${item.id}`)} aria-label={`${tx(T.view)}: ${tx(item.title)}`}>{tx(T.view)}</button>
        </div>
      </div>
    </motion.article>
  );
}

/** Open-book layout: two facing pages on desktop, stacked sheets on mobile. */
export function Journal({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <motion.div className="rounded-lg bg-library p-2 shadow-page sm:p-3 leather" initial={{ opacity: 0, rotateX: 6, y: 18 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ duration: 0.4 }}>
      <div className="grid gap-2 lg:grid-cols-[2fr_3fr] lg:gap-0">
        <section className="paper rounded-md p-4 sm:p-6 lg:rounded-e-none lg:shadow-[inset_-24px_0_30px_-24px_rgba(60,35,10,.55)] rtl:lg:shadow-[inset_24px_0_30px_-24px_rgba(60,35,10,.55)]">{left}</section>
        <section className="paper rounded-md p-4 sm:p-6 lg:rounded-s-none lg:shadow-[inset_24px_0_30px_-24px_rgba(60,35,10,.55)] rtl:lg:shadow-[inset_-24px_0_30px_-24px_rgba(60,35,10,.55)]">{right}</section>
      </div>
    </motion.div>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-5">
      <h1 className="text-3xl text-goldlight sm:text-4xl">{children}</h1>
      {sub && <p className="mt-1 font-type text-sm text-parchment">{sub}</p>}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="paper rounded-md p-8 text-center shadow-page">
      <p className="font-type">{children}</p>
      <button type="button" className="btn-ink mt-4" onClick={() => go('/')}>{useApp().tx(T.browse)}</button>
    </div>
  );
}
