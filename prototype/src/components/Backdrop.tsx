import { PHOTOS } from '../art';

const BY_ROUTE: Record<string, string> = {
  category: PHOTOS.desk, item: PHOTOS.map, checkout: PHOTOS.desk, payment: PHOTOS.reception, confirmation: PHOTOS.tickets,
  bookings: PHOTOS.journal, favorites: PHOTOS.tickets, offers: PHOTOS.travel, profile: PHOTOS.reception, support: PHOTOS.map,
};

/** The photograph behind each page, dimmed so text stays readable. */
export function Backdrop({ route }: { route: string }) {
  const photo = BY_ROUTE[route];
  if (!photo) return null;
  return <div aria-hidden="true" className="fixed inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `linear-gradient(rgba(27,26,23,.72),rgba(27,26,23,.86)), url(${photo})` }} />;
}
