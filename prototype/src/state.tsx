import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Lang, Text } from './i18n';

export interface Booking { ref: string; itemId: string; date: string; qty: number; total: number; name: string; details: string[] }
export interface Draft { itemId: string; date: string; qty: number; details: string[]; name?: string; phone?: string; email?: string; requests?: string }

// Storage can be blocked (private mode, sandboxed previews); the app still works without it.
const read = <V,>(key: string, fallback: V): V => { try { return JSON.parse(localStorage.getItem(key) ?? '') as V; } catch { return fallback; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } };

function useStored<V>(key: string, fallback: V) {
  const [value, set] = useState<V>(() => read(key, fallback));
  useEffect(() => write(key, value), [key, value]);
  return [value, set] as const;
}

function useAppState() {
  const [lang, setLang] = useStored<Lang>('bookvo.proto.lang', new URLSearchParams(window.location.search).get('lang') === 'ar' ? 'ar' : 'en');
  const [favorites, setFavorites] = useStored<string[]>('bookvo.proto.favs', []);
  const [bookings, setBookings] = useStored<Booking[]>('bookvo.proto.bookings', []);
  const [profile, setProfile] = useStored('bookvo.proto.profile', { name: '', phone: '' });
  const [draft, setDraft] = useState<Draft | null>(null);
  const tx = (t: Text) => t[lang === 'en' ? 0 : 1];
  const money = (n: number) => `${n.toLocaleString(lang === 'en' ? 'en-US' : 'ar-EG')} ${lang === 'en' ? 'EGP' : 'ج.م'}`;
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  return {
    lang, tx, money, favorites, bookings, profile, setProfile, draft, setDraft,
    toggleLang: () => setLang(l => (l === 'en' ? 'ar' : 'en')),
    toggleFavorite: (id: string) => setFavorites(f => (f.includes(id) ? f.filter(x => x !== id) : [...f, id])),
    addBooking: (b: Booking) => setBookings(list => [b, ...list]),
    removeBooking: (ref: string) => setBookings(list => list.filter(b => b.ref !== ref)),
  };
}

const Ctx = createContext<ReturnType<typeof useAppState> | null>(null);
export const AppProvider = ({ children }: { children: ReactNode }) => <Ctx.Provider value={useAppState()}>{children}</Ctx.Provider>;
export const useApp = () => useContext(Ctx)!;
