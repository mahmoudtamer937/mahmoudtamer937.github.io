import { useSyncExternalStore } from 'react';

/** Tiny hash router: works on static hosting and from a single HTML file. */
const subscribe = (fn: () => void) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
};
export const useRoute = () => useSyncExternalStore(subscribe, () => window.location.hash.slice(1) || '/').split('/').filter(Boolean);
export const go = (path: string) => { window.location.hash = path; };
