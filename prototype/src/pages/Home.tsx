import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import globe from '../assets/globe.webp';
import lamp from '../assets/lamp.webp';
import shelf from '../assets/shelf.webp';
import typewriter from '../assets/typewriter.webp';
import { BookSpine } from '../components/Book';
import { BookOpening } from '../components/BookOpening';
import { Typewriter } from '../components/Typewriter';
import { CATEGORIES, type Category } from '../data';
import { T } from '../i18n';
import { go } from '../router';
import { useApp } from '../state';

const HEIGHTS = [208, 228, 216, 236, 212, 224, 206, 232, 218];

export function Home() {
  const { tx, lang } = useApp();
  const still = useReducedMotion();
  const [opening, setOpening] = useState<Category | null>(null);
  const open = (cat: Category) => (still ? go(`/category/${cat.id}`) : setOpening(cat));

  return (
    <div className="-mt-5 sm:-mt-8">
      {/* full-bleed cinematic hero */}
      <section className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden bg-cover bg-center rtl:left-auto rtl:right-1/2 rtl:translate-x-1/2" style={{ backgroundImage: `linear-gradient(180deg,rgba(27,26,23,.35),rgba(27,26,23,.15) 55%,#1B1A17), url(${shelf})` }}>
        <div className="relative mx-auto flex min-h-[22rem] max-w-6xl flex-col items-center justify-end px-4 pt-5">
          <img src={lamp} alt="" className="pointer-events-none absolute end-0 top-0 hidden w-48 md:block rtl:-scale-x-100" />
          <img src={globe} alt="" className="pointer-events-none absolute bottom-3 start-0 hidden w-36 lg:block" />
          <motion.div className="paper relative z-0 -mb-10 w-[min(92%,30rem)] sm:-mb-14 rounded-t-sm px-5 pb-14 pt-6 text-center shadow-page sm:pb-[4.5rem]" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }}>
            <h1 className="text-3xl leading-tight sm:text-5xl"><Typewriter text={tx(T.headline)} /></h1>
            <p className="mt-2 font-type text-sm text-library">{tx(T.sub)}</p>
          </motion.div>
          <img src={typewriter} alt="" className="pointer-events-none relative z-10 w-[min(100%,24rem)] drop-shadow-2xl" />
        </div>
      </section>

      <section aria-labelledby="choose" className="mt-3">
        <h2 id="choose" className="text-center text-3xl text-goldlight">{tx(T.choose)}</h2>
        <p className="mt-1 text-center font-type text-sm text-parchment">{tx(T.chooseHint)}</p>

        {/* phones: three short shelves; wide screens: one long shelf of nine */}
        <ul className="mt-4 grid grid-cols-3 gap-y-6 md:grid-cols-9 md:gap-y-0">
          {CATEGORIES.map((cat, i) => (
            <li key={cat.id} className="flex flex-col justify-end">
              <div className="px-1.5 md:px-1"><BookSpine cat={cat} height={HEIGHTS[i] - (lang === 'ar' ? 40 : 0)} onOpen={() => open(cat)} /></div>
              <div aria-hidden="true" className="wood h-4" />
            </li>
          ))}
        </ul>
      </section>

      <AnimatePresence>{opening && <BookOpening cat={opening} onDone={() => go(`/category/${opening.id}`)} />}</AnimatePresence>
    </div>
  );
}
