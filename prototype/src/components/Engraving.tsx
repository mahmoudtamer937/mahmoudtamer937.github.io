import type { CategoryId } from '../data';

/** Engraved-style plates: fine strokes plus hatching, drawn for this prototype. */
const ART: Record<CategoryId, string> = {
  flights: 'M32 6c3 0 4 4 4 9v11l22 13v6L36 38v12l7 5v4l-11-3-11 3v-4l7-5V38L6 45v-6l22-13V15c0-5 1-9 4-9z',
  hotels: 'M8 56V24l8-6v-6h8v6h4V8h8v10h4v-6h8v6l8 6v32H36V44h-8v12zM14 30h6v6h-6zm15 0h6v6h-6zm15 0h6v6h-6zM14 42h6v6h-6zm30 0h6v6h-6z',
  trips: 'M4 54l18-30 9 15 7-10 22 25zM46 26c-1-7 0-11 1-14-4-2-9-1-11 3 4-1 7 0 9 2-5 0-8 3-8 7 3-3 6-4 9-4-2 3-3 7-2 10 1-2 2-3 2-4z',
  dining: 'M6 46h52v5H6zm4-3c1-13 10-22 19-23v-3a3 3 0 116 0v3c9 1 18 10 19 23z',
  barber: 'M14 8l24 34a9 9 0 11-5 4L29 39l-4 7a9 9 0 11-5-4l7-10L9 11zm36 0L37 30l-4-6L45 8zM16 46a4 4 0 100 8 4 4 0 000-8zm26 0a4 4 0 100 8 4 4 0 000-8z',
  cars: 'M6 44c0-6 3-9 9-10l8-12h18l9 12c6 1 9 4 9 10v3h-5a7 7 0 00-14 0H24a7 7 0 00-14 0H6zM25 26l-6 9h11v-9zm9 0v9h12l-6-9zM17 41a6 6 0 100 12 6 6 0 000-12zm30 0a6 6 0 100 12 6 6 0 000-12z',
  events: 'M6 18h52v9a6 6 0 000 12v9H6v-9a6 6 0 000-12zm14 6v18h2V24zm17 2l-3 6-7 1 5 5-1 7 6-3 6 3-1-7 5-5-7-1z',
  sports: 'M22 6c11 0 18 9 16 20-1 6-5 11-10 13l18 17-5 5-18-18c-9 2-18-6-18-16C5 15 12 6 22 6zm0 6c-6 0-11 6-11 14s5 12 11 12 11-6 11-14-5-12-11-12zm28-2a7 7 0 110 14 7 7 0 010-14z',
  more: 'M32 12c-6-5-16-6-24-3v40c8-3 18-2 24 3 6-5 16-6 24-3V9c-8-3-18-2-24 3zm-3 34c-5-3-11-3-17-2V14c6-1 12 0 17 3zm23-2c-6-1-12-1-17 2V17c5-3 11-4 17-3z',
};

export function Engraving({ id, className }: { id: CategoryId; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`hatch-${id}`} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3" stroke="currentColor" strokeWidth="1.1" />
        </pattern>
      </defs>
      <path d={ART[id]} fill={`url(#hatch-${id})`} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" fillRule="evenodd" />
    </svg>
  );
}
