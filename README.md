# The Art of Frame

Portfolio of Nguyen Duc Gia Bao. Vite, React, TypeScript, GSAP ScrollTrigger, Three.js.

    npm install
    npm run dev
    npm run build

## Where things are

- **Wording**: `src/i18n/en.ts` and `src/i18n/vi.ts`. Both have the same shape; `npm run build` fails if one is missing a line.
- **Facts that do not depend on language** (links, stacks, video caption times, photo order): `src/content.ts`.
- **Default language**: English. The visitor's choice is remembered. `?lang=vi` opens the site in Vietnamese, handy for sharing.
- **Add a language**: copy `en.ts`, translate it, add it to `languages` in `src/i18n/index.ts`. Check that the four typefaces cover it.
- **Type**: Playfair, Geist, IBM Plex Mono, Mynerve. All four include the full Vietnamese set, so no letter falls back to another font. Check this before swapping one.

## Changing things

- LinkedIn: set `value` and `href` in `contacts`. Links without a `href` are not shown.
- Project video: `public/reels/<id>.mp4` with a poster `<id>.webp`. `cues` in `src/content.ts` are the seconds at which each caption starts, `length` is the running time.
- Portrait: replace `public/frames/portrait.webp` with a square cut-out (transparent background, subject facing left).
- Photographs: `public/frames/life-<name>.webp` (colour, 1200 x 800) and `life-<name>-s.webp` (black and white, 480 px). Order on the film strips: `rolls` in `src/content.ts`.

All other pictures in `public/frames` are computer-rendered for this site. The screens for ERP, Chips Task, FreshStore and NSI are illustrations with fictional data.

## Effects, and what each one is for

- `components/CutTitle.tsx`: the Works headline, cut into strips that line up as you scroll.
- `components/Dust.tsx`: the projector light leading into the theatre.
- `components/Gate.tsx`: the film slipping between two projects, or when scrolled hard.
- `lib/burn.ts`: opening a main project burns the frame through to its page.
- `components/FilmLoop.tsx`: the rewind button at the end.

For visitors who ask for reduced motion they are switched off; the dust and the loop stay, standing still.

## Layouts

`useLayout()` in `src/lib/store.ts` picks one of three and writes it to `<html data-layout>`:

- `film`: wide screens, full pinned scenes.
- `pocket`: phones and tablets held upright, the same scenes cut for a narrow screen. Styles are at the end of `scenes.css` and near the second bill in `works.css`.
- `flat`: phones on their side and reduced motion, a plain vertical page.

## Project pages and recordings

- **Scroll effects** inside a project page: `src/lib/reading.ts`. They are off when the visitor asks for less motion.
- **Close-up** (tap a recording to zoom): `src/scenes/CloseUp.tsx`.
- **Two sizes of each recording** in `public/reels`: `name.mp4` is the original, `name-s.mp4` is a light copy (1280 wide, no sound). `src/lib/net.ts` picks one: phones and slow connections get the light copy, and the close-up loads the original unless the connection is slow. When a recording is replaced, make both files.

## Sharing card

`public/og.jpg` is the picture shown when the link is pasted into a chat. Set `VITE_SITE_URL` in `.env` (or in the host's settings) to the site's full address before building; most apps ignore a picture without one. The canonical address, `robots.txt` and `sitemap.xml` are made from the same value.
