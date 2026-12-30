import { motion, useReducedMotion } from 'framer-motion';
import type { Category } from '../data';
import { useApp } from '../state';
import { COVERS, PLAIN } from '../art';
import { Engraving } from './Engraving';

const Art = ({ cat }: { cat: Category }) => (
  <>
    <img src={COVERS[cat.id]} alt="" className="absolute inset-0 h-full w-full rounded-[3px_8px_8px_3px] object-fill" />
    {PLAIN.includes(cat.id) && <Engraving id={cat.id} className="absolute left-[29%] top-[30%] w-[48%] text-goldlight" />}
  </>
);

/** A leather volume on the homepage shelf; it slides out on hover or focus. */
export function ShelfBook({ cat, onOpen }: { cat: Category; onOpen: () => void }) {
  const { tx } = useApp();
  const still = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      aria-label={`${tx(cat.title)} — ${tx(cat.tagline)}`}
      className="group flex w-full flex-col items-center gap-2 text-goldlight"
      whileHover={still ? undefined : { y: -12, scale: 1.04 }}
      whileFocus={still ? undefined : { y: -12, scale: 1.04 }}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
    >
      <span className="relative block aspect-[33/44] w-full drop-shadow-[0_14px_12px_rgba(0,0,0,.65)]"><Art cat={cat} /></span>
      <span className="flex min-h-[2.6rem] items-start justify-center text-center font-display text-base font-bold leading-tight sm:text-lg">{tx(cat.title)}</span>
    </motion.button>
  );
}

/** Large front cover: category pages and the opening animation. */
export function BookCover({ cat, className = '' }: { cat: Category; className?: string }) {
  return (
    <div className={`relative aspect-[33/44] drop-shadow-2xl ${className}`}>
      <Art cat={cat} />
    </div>
  );
}
