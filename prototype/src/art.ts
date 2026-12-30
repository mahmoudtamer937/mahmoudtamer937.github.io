/** Photographs and book covers supplied by the project owner. */
import type { CategoryId } from './data';
import barber from './assets/covers/barber.webp';
import cars from './assets/covers/cars.webp';
import diningCover from './assets/covers/dining.webp';
import events from './assets/covers/events.webp';
import flights from './assets/covers/flights.webp';
import hotels from './assets/covers/hotels.webp';
import more from './assets/covers/more.webp';
import sports from './assets/covers/sports.webp';
import trips from './assets/covers/trips.webp';
import desk from './assets/photos/desk.webp';
import hero from './assets/photos/hero.webp';
import journal from './assets/photos/journal.webp';
import map from './assets/photos/map.webp';
import openbook from './assets/photos/openbook.webp';
import reception from './assets/photos/reception.webp';
import tickets from './assets/photos/tickets.webp';
import travel from './assets/photos/travel.webp';

export const PHOTOS = { desk, hero, journal, map, openbook, reception, tickets, travel };
export const COVERS: Record<CategoryId, string> = { flights, hotels, trips, dining: diningCover, barber, cars, events, sports, more };
/** Covers without their own emblem get the engraved symbol on top. */
export const PLAIN: CategoryId[] = ['cars', 'sports', 'more'];
export const SCENES: Partial<Record<CategoryId, string>> = { flights: travel, hotels: reception, trips: map, events: tickets, more: desk };
