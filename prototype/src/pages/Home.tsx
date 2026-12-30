import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { PHOTOS } from '../art';
import { ShelfBook } from '../components/Book';
import { BookOpening } from '../components/BookOpening';
import { Typewriter } from '../components/Typewriter';
import { CATEGORIES, type Category } from '../data';
import { T } from '../i18n';
import { go } from '../router';
import { useApp } from '../state';

export function Home() {
  const { tx } = useApp();
  const still = useReducedMotion();
  const [opening, setOpening] = useState<Category | null>(null);
  const open = (cat: Category) => (still ? go(`/category/${cat.id}`) : setOpening(cat));

  return (
    <div className="-mt-5 sm:-mt-8">
      {/* full-bleed cinematic hero */}
      <section className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden bg-cover bg-center rtl:left-auto rtl:right-1/2 rtl:translate-x-1/2" style={{ backgroundImage: `linear-gradient(180deg,rgba(27,26,23,.45),rgba(27,26,23,.2) 55%,#1B1A17), url(${PHOTOS.hero})` }}>
        <div className="mx-auto flex min-h-[21rem] max-w-6xl items-center justify-center px-4 py-10 sm:min-h-[27rem]">
          <motion.div className="paper w-[min(100%,34rem)] rounded-sm border border-gold px-6 py-8 text-center shadow-page" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }}>
            <h1 className="text-4xl leading-tight sm:text-6xl"><Typewriter text={tx(T.headline)} /></h1>
            <p className="mt-3 font-type text-sm text-library">{tx(T.sub)}</p>
          </motion.div>
        </div>
      </section>

      <section aria-labelledby="choose" className="mt-4">
        <h2 id="choose" className="text-center text-3xl text-goldlight">{tx(T.choose)}</h2>
        <p className="mt-1 text-center font-type text-sm text-parchment">{tx(T.chooseHint)}</p>

        {/* phones: three short shelves; wide screens: one long shelf of nine */}
        <ul className="mt-6 grid grid-cols-3 gap-y-6 md:grid-cols-9 md:gap-y-0">
          {CATEGORIES.map((cat) => (
            <li key={cat.id} className="flex flex-col justify-end">
              <div className="px-2 md:px-1.5"><ShelfBook cat={cat} onOpen={() => open(cat)} /></div>
              <div aria-hidden="true" className="wood h-4" />
            </li>
          ))}
        </ul>
      </section>

      <AnimatePresence>{opening && <BookOpening cat={opening} onDone={() => go(`/category/${opening.id}`)} />}</AnimatePresence>
    </div>
  );
}
