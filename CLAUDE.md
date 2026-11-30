# CLAUDE.md

Website for **Shen Tours Sri Lanka** (confirmed brand name; the current site trades as "Ceylon Shen
Tours") — tourists browse private Sri Lanka tours and request bookings. Rebuild of
ceylonshentours.com. Planning docs are in `docs/` (start with
`README.md`). Draft 1 is the homepage only. Current status, next phases and decisions: `docs/11-homepage-roadmap.md` (design detail in `docs/09-road-book-immersive-plan.md`).

## Stack (see docs/04-tech-stack.md)

Plain HTML (no framework) · Vite · Tailwind CSS v4 · GSAP 3 (ScrollTrigger, SplitText, DrawSVG) ·
Lenis · vanilla JS modules · Bun.

## Commands

`bun run dev` (Vite, http://localhost:5173) · `bun run build` ·
`bun run preview`. Media/data tools (Python, need ffmpeg/cwebp): `tools/make_frames.py`,
`tools/make_images.py`, `tools/make_loops.py` (`--hd` for page openings), `tools/fetch_geo.py` (coastline +
road legs → `src/data/geo/`), `tools/make_og.py` (share images, needs Chrome). Lint and format are not set up yet. Every new HTML page needs a row in `pages`
(SEO) and an entry in `build.rollupOptions.input`, both in `vite.config.js`.

## Rules

- **Business facts live only in `src/data/business.json`.** Phone, WhatsApp, address, licence
  number, review links. A `null` field renders nowhere. Never invent a placeholder value, review,
  rating, award, drive time, quote or "No.1" claim. `docs/00-business-brief.md` tracks what is
  confirmed.
- **Money is stored in minor units (cents)** and rendered with the `money` helper. `null` price =
  "Ask for a price"; unconfirmed itinerary = "Ask for itinerary". Transfer data: `src/data/transfers.json`.
- **Prices and offers come from `src/data/`.** Never hard-code a price in HTML by hand. Offers
  carry `validFrom`/`validTo` and expired ones never render.
- **SEO is part of every page.** One primary keyword per page (map in `docs/02-seo-strategy.md`),
  one H1, unique title ≤ 60 chars, meta description ≤ 155 chars, canonical, OG image, JSON-LD.
- **Visitor-facing strings are translatable** (en + pl). Page text uses `{{t 'key'}}` with the
  string in `src/i18n/en.json` and `pl.json`; browser strings use `t()` from `src/js/lib/i18n.js`
  (`js.` keys in `pl.json`); data strings from `src/data/` get a `data.<English text>` key in `pl.json`
  (`{{tr x}}`); plurals use `{{tn}}` / `tn()`. Never hard-code new visitor text in a partial or section module.
- **Content renders without JavaScript.** Animations add motion to content already visible in
  the HTML. Never hide LCP text behind a JS reveal. The preloader (first visit per session, max ~3.5 s) and the iris page transition live in `src/js/lib/curtain.js`; both clear themselves after 4 s without JS and are skipped with reduced motion.
- **One Lenis instance** (`src/js/motion.js`). All GSAP work goes through `gsap.matchMedia()`,
  respects `prefers-reduced-motion`, and is simplified on mobile. One module per section in
  `src/js/sections/`, each exporting `init()`.
- **Design tokens win.** Colours, type, spacing, radii, easing and durations come from the
  `@theme` tokens in `src/styles/main.css`. Don't hand-pick values that aren't tokens.
- Performance budget (doc 04): LCP < 2.0 s mobile, CLS < 0.05, JS < 90 KB gzip.
- Images: AVIF/WebP, explicit width/height, descriptive alt text (place + subject).
- Accessibility: keyboard reachable, visible focus, WCAG AA contrast, labelled form fields.
