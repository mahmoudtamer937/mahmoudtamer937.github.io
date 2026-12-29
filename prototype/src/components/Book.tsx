import { motion, useReducedMotion } from 'framer-motion';
import type { Category } from '../data';
import { useApp } from '../state';
import { Engraving } from './Engraving';

const Band = ({ at }: { at: string }) => <span aria-hidden="true" className={`absolute inset-x-0 h-[3px] border-y border-goldlight/80 ${at}`} />;

/** Spine version: used on the homepage shelf. */
export function BookSpine({ cat, height, onOpen }: { cat: Category; height: number; onOpen: () => void }) {
  const { tx, lang } = useApp();
  const still = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      aria-label={`${tx(cat.title)} — ${tx(cat.tagline)}`}
      className="leather relative flex w-full flex-col items-center justify-between rounded-t-md px-1 pb-4 pt-6 text-goldlight shadow-book"
      style={{ backgroundColor: cat.leather, height }}
      whileHover={still ? undefined : { y: -16, scale: 1.05 }}
      whileFocus={still ? undefined : { y: -16, scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
    >
      <Band at="top-3" />
      <Engraving id={cat.id} className="mt-2 h-9 w-9 sm:h-11 sm:w-11" />
      <span className={`font-display text-lg font-bold leading-tight sm:text-xl ${lang === 'en' ? 'tracking-wide [writing-mode:vertical-rl] rotate-180 max-sm:text-base' : 'max-sm:text-sm'}`}>{tx(cat.title)}</span>
      <span aria-hidden="true" className="font-type text-[10px] opacity-80">BOOKVO</span>
      <Band at="bottom-2" />
    </motion.button>
  );
}

/** Front-cover version: used on category pages and the opening animation. */
export function BookCover({ cat, className = '' }: { cat: Category; className?: string }) {
  const { tx } = useApp();
  return (
    <div className={`leather relative flex aspect-[3/4] flex-col items-center justify-center gap-4 rounded-md p-5 text-center text-goldlight shadow-book ${className}`} style={{ backgroundColor: cat.leather }}>
      <span aria-hidden="true" className="absolute inset-3 rounded-sm border-2 border-goldlight/70" />
      <span aria-hidden="true" className="absolute inset-5 rounded-sm border border-goldlight/40" />
      <Engraving id={cat.id} className="h-2/5 w-2/5" />
      <span className="px-4 font-display text-2xl font-bold leading-tight">{tx(cat.title)}</span>
      <span className="font-type text-[11px]">BOOKVO · VOL. {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][['flights', 'hotels', 'trips', 'dining', 'barber', 'cars', 'events', 'sports', 'more'].indexOf(cat.id)]}</span>
    </div>
  );
}
