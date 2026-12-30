# BOOKVO — library prototype

A design prototype: React, TypeScript, Tailwind CSS and Framer Motion.
It uses invented demonstration listings. No reservations or payments are made, and no card details are requested.
It is separate from the live site in `../book`.

```sh
npm install
npm run dev                          # local development
npm run build                        # type-check and production build into dist/
npx vite build --mode single         # one self-contained HTML file
```

- `src/data.ts` — categories, their booking fields, and sample listings
- `src/i18n.ts` — every string as an English/Arabic pair
- `src/components` — books, opening animation, typewriter, listing cards, open-book layout
- `src/pages` — home, category and results, details, checkout, payment, confirmation, journal, favourites, offers, profile, support

The photographs and book covers in `src/assets` were supplied by the project owner. The plain covers for cars, sports and more are recolours of one of them.
