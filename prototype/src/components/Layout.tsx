import type { ReactNode } from 'react';
import logo from '../assets/logo-light.svg';
import { T, type Text } from '../i18n';
import { useApp } from '../state';

const LINKS: [string, Text, string][] = [
  ['home', T.library, 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 3 15-4 1z'],
  ['offers', T.offers, 'M4 12V4h8l8 8-8 8zM8.5 8.500h.01'],
  ['bookings', T.bookings, 'M5 3h13v18H7a2 2 0 01-2-2zM9 8h6M9 12h6'],
  ['favorites', T.favorites, 'M6 3h12v18l-6-5-6 5z'],
  ['profile', T.profile, 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-7 15-7 16 0'],
];
const href = (p: string) => (p === 'home' ? '#/' : `#/${p}`);

export function Layout({ page, children }: { page: string; children: ReactNode }) {
  const { tx, toggleLang } = useApp();
  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <a href="#content" onClick={e => { e.preventDefault(); document.getElementById('content')?.focus(); }} className="btn-gold sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50">{tx(T.skip)}</a>
      <p className="bg-burgundy px-3 py-1.5 text-center text-xs text-ivory">{tx(T.demo)}</p>
      <header className="sticky top-0 z-30 border-b border-gold/30 bg-ink/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <a href="#/" className="flex items-center gap-2" dir="ltr" aria-label="BOOKVO — بوك فو">
            <img src={logo} alt="" className="h-7 sm:h-8" />
          </a>
          <span className="hidden font-display text-lg text-goldlight sm:inline" lang="ar">بوك فو</span>
          <nav aria-label="Primary" className="ms-auto hidden items-center gap-1 md:flex">
            {LINKS.map(([p, label]) => (
              <a key={p} href={href(p)} aria-current={page === p ? 'page' : undefined} className="border-b-2 border-transparent px-3 py-2 text-sm text-parchment hover:text-ivory aria-[current]:border-gold aria-[current]:text-goldlight">{tx(label)}</a>
            ))}
          </nav>
          <button type="button" onClick={toggleLang} className="btn-line ms-auto !min-h-10 !px-3 md:ms-0">{tx(T.language)}</button>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 outline-none sm:py-8">{children}</main>
      <footer className="border-t border-gold/30 px-4 py-8 text-center text-sm text-parchment">
        <img src={logo} alt="BOOKVO" className="mx-auto h-7" />
        <p className="mt-2 font-type">Book Anything. Anywhere. · احجز أي حاجة، في أي مكان.</p>
        <p className="mt-3"><a className="underline underline-offset-4" href="#/support">{tx(T.support)}</a></p>
      </footer>
      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-gold/40 bg-ink md:hidden">
        {LINKS.map(([p, label, icon]) => (
          <a key={p} href={href(p)} aria-current={page === p ? 'page' : undefined} className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] text-parchment aria-[current]:text-goldlight">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
            {tx(label)}
          </a>
        ))}
      </nav>
    </div>
  );
}
