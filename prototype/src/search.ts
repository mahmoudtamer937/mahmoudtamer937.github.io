import type { CategoryId } from './data';

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

/** The last search per category lives in memory, so details and checkout can reuse it. */
const last: Partial<Record<CategoryId, Record<string, string>>> = {};
export const rememberSearch = (id: CategoryId, values: Record<string, string>) => { last[id] = values; };
export const recallSearch = (id: CategoryId) => last[id] ?? {};

export const nightsBetween = (a?: string, b?: string) => (a && b ? Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 864e5)) : 1);
