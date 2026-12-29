import { motion } from 'framer-motion';
import type { Category } from '../data';
import { useApp } from '../state';
import { BookCover } from './Book';

/** Full-screen "the book opens" transition. Skipped entirely for reduced motion. */
export function BookOpening({ cat, onDone }: { cat: Category; onDone: () => void }) {
  const { lang, tx } = useApp();
  const rtl = lang === 'ar';
  const flip = { rotateY: rtl ? 165 : -165 };
  const hinge = { transformOrigin: rtl ? 'right center' : 'left center', backfaceVisibility: 'hidden' as const };
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink/90 [perspective:1600px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" aria-label={`${tx(cat.title)}…`}>
      <motion.div className="relative w-56 [transform-style:preserve-3d] sm:w-72" initial={{ scale: 0.6, y: 60 }} animate={{ scale: 1.15, y: 0 }} transition={{ duration: 0.45 }}>
        <div className="paper absolute inset-1 grid place-items-center rounded-md"><span className="font-type text-sm">{tx(cat.tagline)}</span></div>
        {[0.62, 0.52, 0.42].map((delay, i) => (
          <motion.div key={delay} className="paper absolute inset-1 rounded-md border border-library/20" style={{ ...hinge, zIndex: 3 - i }} animate={flip} transition={{ delay, duration: 0.55, ease: 'easeInOut' }} />
        ))}
        <motion.div className="relative z-10" style={hinge} animate={flip} transition={{ delay: 0.3, duration: 0.65, ease: 'easeInOut' }} onAnimationComplete={() => window.setTimeout(onDone, 420)}>
          <BookCover cat={cat} />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
