# 11 — Homepage roadmap and handoff (2026-11-26, updated 2026-11-30)

The single place for where the homepage stands and what comes next. Details of each moment live
in `docs/09-road-book-immersive-plan.md` (the "Book on the spot" section and the phase table);
this file adds the decisions made in conversation that aren't written anywhere else.

## Ground rules (carry these over)

- Never invent facts, prices, quotes, review counts or extras. Unconfirmed prices show
  **"Ask for a price"**. Business facts live only in `src/data/business.json`.
- Handwriting on the page is the road book's own voice, never signed as Shen unless it's his quote.
- Commit or push only when the user asks.
- Each phase ends with the user's design review in the browser (dev server: port 5180).
- Every animation has a reduced-motion version; content is in the HTML without JS.
- GSAP overrides CSS `translate`/`rotate`: animate an inner wrapper instead.
- Section modules init in page order; `main.js` sorts ScrollTriggers after init (pins first).

## Done

- **R0** Asset hunt: 80 free clips/photos in git-ignored `assets-src/`, manifest
  `src/images/manifest.tsv`, credits `src/images/CREDITS.md`, `tools/download_assets.py`.
- **R1** Road Book design system, all 14 sections restyled.
- **R2** Route map (pins until drawn, horizontal, hover/tap stop cards, scrapbook photos),
  Udawalawe "follow the tracks" section. Sinhala/Tamil names dropped.
- **R3** Scroll-scrubbed road hero (commit fcd8f14). Reusable engine `src/js/lib/frames.js`;
  frames made with `tools/make_frames.py` into `public/media/<name>/{d,m}/`.
- **R3.5** Book on the spot, steps 1–5 (data model, trip slip, Arrivals, timetable, price block). Built, review pending.
- **Polish `/pl/`** P1–P3 (shell, sections, JSON-LD / indexable). Built, proofread outstanding.
- **R4** Sigiriya climb. Built; phone frames 54 of 72.
- **R5.1** season dial, **R5.2** cool hills, **R5.3** experiences strip, **R5.4** small touches (ticket tilt, punch, petals, stamp). Built, review pending.
- **R6.1** footer picture credits, style tile deleted · **R6.2** axe 0 violations and 0 px overflow (360 / 1280) · **R6.3** lazy frame loading (first phone load 5.4 MB to 3.0 MB) · **R6.4** Lighthouse run, ARIA fix, non-blocking fonts · **R6.5** phone hero 80 to 56 frames (3.1 MB to 2.1 MB). Built 2026-11-30, review pending.
- **Tools added:** `tools/check_frames.py`, `tools/check_a11y.py`, `tools/check_weight.py`, `tools/check_lighthouse.sh`.
- **Not built, by design:** "A day on tour" (needs owner itineraries), trip-length picker and route drive times (owner data), Nine Arch reveal / tour loops / Kandy loop / Galle footer (need clips).

## Next phases, in order

**R3.5 Book on the spot** (steps 1–5 built, review pending; most important for the business — Shen sells transfers, day
trips, short and round tours that tourists book on the spot)
- Trip slip shared by the whole page: "Add to my trip" on every bookable thing, pinned
  "My trip" tab, one ready-written WhatsApp message, saved in localStorage.
- New **Arrivals** section after the hero: flip-letter arrivals board (route, drive time, price)
  + transfer slip (Arrival/Departure, hotel, date/time, flight no., people/bags).
- Tours → **timetable** with luggage-tag filters (Day trips · 2–3 days · Round · Wildlife ·
  Culture · Beach); each ticket: days/nights, stops, start time, price per person and for 1/2
  people, Itinerary (opens a short itinerary inside the ticket until tour pages exist), Add to trip.
- Where to go: "N tours stop here" → filters the timetable. Route stops and Udawalawe add to slip.
- Price confidence: a worked price example, payment and cancellation in brief, reply-time note.
- Facts available now: transfers from $25, day trips from $45/day, round tours from $65 pp/day.

**R3.6 Trust** (as soon as the owner sends material)
- Real Google/TripAdvisor reviews with name/date and overall rating (`reviews.json` is empty).
- SLTDA licence stamp + legal name; real vehicle photos; Shen and guides with languages
  (a Polish speaker would be the headline); remove every "Photo to come".

**R4 Sigiriya climb** (built 2026-11-30, review pending; phone frames incomplete: 54 of 72, re-run `python3 tools/make_frames.py sig` locally, then `python3 tools/check_frames.py`) — see "R4 build" below.

**R5 Planning help + remaining motion** (split into steps; R5.1 season dial, R5.2 cool hills, R5.3 experiences strip and R5.4 small touches built 2026-11-30, review pending)
- Season dial: **done (R5.1)**. Trip-length picker (4/7/10/14 days →
  sample route on the map → tour or slip), drive times on route legs.
- Cool hills: **done (R5.2)**. "Pages from the road" strip: **done (R5.3)**. Ticket punch/tilt, petals, stamp: **done (R5.4)**.
  Still open: Nine Arch train, tour loops, Kandy hover loop, Galle footer (clips), "A day on tour" (owner itineraries).

**R6 Finishing** (R6.1 to R6.5 built 2026-11-30, review pending) — **done:** on-site picture credits, `/style-tile.html` deleted (R6.1); axe and overflow fixes (R6.2); lazy frame loading (R6.3); Lighthouse, ARIA fix, non-blocking fonts (R6.4).
Lighter phone hero (R6.5).
Still to do: Lighthouse on real internet with gzip (target LCP < 2.0 s, JS < 90 KB gzip), keyboard walk-through on a real phone.

**Polish `/pl/`** (right after R3.5; three phases, tracker below)
- **P1 Shell** (done 2026-11-30): language infrastructure, head, header, menu, footer, hero, trip slip.
- **P2 Sections** (done 2026-11-30): every other section, its data overlays (`tours`, `destinations`, `faqs`, `offers`,
  `guides`, `transfers`, `route`) and the browser-side strings (arrivals, tours).
- **P3 Go-live** (built 2026-11-30, review pending): Polish JSON-LD (FAQPage, tours), `index: true`, hreflang
  pairs, Polish keywords from doc 09, headline overflow check. Native-speaker proofread still to do.

**After the homepage** — inner pages (notes below) and Draft 2 onward (`docs/06-roadmap.md`). The Polish `/pl/` homepage is already built (P1–P3).

## Next action checklist (2026-11-30)

**1. On your machine (nothing blocked)**
- [ ] Unzip the delivery zips into the repo in order; remove old phone hero frames: `cd public/media/road/m && rm -f 00{57..80}.webp`.
- [ ] `bun run build`: no `[i18n] missing pl string` lines.
- [ ] Re-make Sigiriya phone frames: `python3 tools/make_frames.py sig`, then `python3 tools/check_frames.py` (all `ok`).
- [ ] `bash tools/check_lighthouse.sh` (set `CHROME_PATH`); send the numbers. Targets: LCP < 2.0 s, JS < 90 KB gzip.
- [ ] Add authors for `wmLeopard`, `wmGathering`, `wmUdaCalf`, `wmUdaElephant`, `wmGalVihara` in `PHOTOS` (`vite.config.js`), from each Commons page.

**2. Design review in the browser (port 5180)**
- [ ] R3.5 booking flow · R4 Sigiriya climb · R5.1–5.4 · R6 credits, font swap, phone hero smoothness · `/pl/` · keyboard and screen reader on a real phone.

**3. Owner material** (unblocks R3.6 and parts of R5): see "Owner checklist" below.

**4. Clips for R5.5:** Nine Arch reveal, tour loops, Kandy hover loop, Galle footer (keys in `CREDITS.md`).

**5. Polish go-live:** native-speaker proofread; confirm the domain (turns on canonical and hreflang).

**6. After the homepage:** Draft 2 (tour pages, booking request, contact, legal, sitemap / robots), then Drafts 3 and 4 (`docs/06-roadmap.md`).

## Decisions (2026-11-30)

- Booking (R3.5) comes before Sigiriya (R4).
- Polish (`/pl/`) comes right after R3.5, before R5's extra visuals. Slip text and Arrivals strings
  are written so every string can be translated.
- Deposits stay WhatsApp-only for now (`business.booking.mode = "whatsapp"`).
- "How it works" merges into the trip slip; the basics checklist folds into the FAQ (R3.5 step 5).
- No owner data yet: everything unconfirmed renders **Ask for a price** / **Ask for itinerary**.

## R6.5 build (lighter phone hero)

- **Change.** `public/media/road/m/` went from 80 to 56 frames (every ~1.4th frame kept, same 0 to 23 s span, renumbered `0001`–`0056`; poster unchanged). `count` in `hero.js` and in `make_frames.py` is 56. Phone hero is 2.1 MB (was 3.1 MB); first load on a 390 px phone measured 2.1 MB / 57 files. Re-encoding at lower quality saved under 25 %, so it was not done.
- **Review.** On a phone the scrub should still look smooth (about 25 px of scroll per frame). If it looks steppy, re-make 80 frames: set `count` back to 80 in both places and run `python3 tools/make_frames.py road` (needs `assets-src`).
- **Old files.** `0057.webp` to `0080.webp` must be deleted from `public/media/road/m/` (a zip cannot delete).

## R6.4 build (Lighthouse)

- **Tool.** `bash tools/check_lighthouse.sh` (mobile preset, `/` and `/pl/`, against `bun run preview`).
- **Result here (offline sandbox, no gzip, images and fonts blocked):** accessibility 100, SEO 100, best practices 96 (only console errors from blocked images), CLS 0. Performance 61 to 75 and swinging between runs, LCP 4.9 to 5.5 s: **not trustworthy**, run it on your machine. The LCP element is the hero intro text, so it is not waiting on frames.
- **Fixed.** `aria-label` on the hills `<div>` was not allowed: now `role="group"`. Google Fonts stylesheet no longer blocks first paint (`media="print"` + `onload`, with a `<noscript>` copy). Noto Sans Sinhala and Tamil removed from the font request (no Sinhala or Tamil text is on the page since R2; the `lang='si'` / `'ta'` CSS rules are now dead).
- **Check on your machine.** Text should show at once in a fallback font and swap to Big Shoulders / Kalam without the layout jumping (CLS stays near 0).

## R6.3 build (lazy frames)

- **Change.** `createFrameSequence(..., { lazy: element })` in `src/js/lib/frames.js` waits to download until the element is within 1.5 screens of the viewport. The Sigiriya climb and cool hills use it (`lazy: stage`); the hero still loads at once.
- **Measured here (390 px phone, local server):** first load 5.4 MB / 215 files before, 3.0 MB / 81 files after (hero only). Sigiriya frames (about 1 MB on phones) start after scrolling near them, hills (1.4 MB) later.
- **Check.** `python3 tools/check_weight.py` prints frame counts and KB at the top, y=4000 and y=9000 (same setup as `check_a11y.py`).
- **Open.** Hero 3 MB on phones is the next target. The 18 missing Sigiriya phone frames show as 404s until re-made (R4 note).

## R6.2 build (accessibility and overflow)

- **Tool.** `python3 tools/check_a11y.py` runs axe plus a sideways-overflow check on `/` and `/pl/` at 360 px and `/` at 1280 px with reduced motion on (setup in the file header). Result after the fixes: 0 axe violations, 0 px overflow, all three.
- **Fixed.** Yellow handwriting on laterite was 4.0:1: now paper white in the timetable, Udawalawe and journal sections. Header badge and PL / EN link names now contain their visible text (badge uses hidden text; link reads "PL, Polski"; season month buttons read "Jan, January"). Header "Plan my tour" hides below 400 px in both languages (the trip tab and hero keep the path). `.btn-ticket` wraps instead of `nowrap` (Polish transfer button overflowed). Grid fixes (`minmax(0, 1fr)`) in the Sigiriya chapters and the route stop rows on phones; `#route` clips sideways overflow on wide screens.
- **Not covered.** Lighthouse, real-phone keyboard and screen-reader pass, scrolling states (pins, frames), images that did not load offline.

## R6.1 build (picture credits, style tile gone)

- **Credits.** Footer "Picture credits" (`<details>`, only when there are credits): `pictureCredits()` in `vite.config.js` lists each Wikimedia photo whose key appears in a partial, data file or section module, with title, author (only if the `credit` string in `PHOTOS` names one), licence and Commons link. Keys: `footer.credits`, `footer.creditsNote` (en + pl). Unsplash / Pexels get one thank-you line (no attribution required).
- **Authors missing.** Five CC BY-SA photos show no author (`wmLeopard`, `wmGathering`, `wmUdaCalf`, `wmUdaElephant`, `wmGalVihara`): look each up on its Commons page and prefix it in `PHOTOS[...].credit` ("Name, Wikimedia Commons, CC BY-SA 4.0"). Do not guess.
- **New Wikimedia photo?** Add `credit` in `PHOTOS` and a row in `src/images/manifest.tsv`; the footer picks it up.
- **Deleted.** `style-tile.html` and its `pages` / `rollupOptions.input` rows.
- **Checked here:** `vite build` clean, no missing Polish strings; seven credits render on `/` and the heading on `/pl/`.

## R5.4 build (small touches)

- **Files.** `src/js/lib/touches.js` (started from `tours.js`), `.ticket` / `.is-punched` / stamp rules in `src/styles/main.css`.
- **Ticket tilt.** Desktop mouse only: tickets tilt up to 5deg toward the cursor (`--tilt-x`, `--tilt-y`; uses `transform`, so GSAP is not involved).
- **Punch.** The ticket's hole goes dark (`.is-punched`) while its tour is on the trip; it follows the button state (slip, reload, other buttons).
- **Petals.** Nine pink / yellow / laterite petals puff from any "Add to my trip" button when an item is added (not on load or removal).
- **Stamp.** The price stamp on the sticky tour photo thumps down when a tour becomes active.
- **Reduced motion.** Petals, tilt, punch and stamp animations are all off; the punched hole still shows.
- **Not built: "A day on tour".** It needs real itineraries and times from the owner (owner checklist); a made-up day would break the no-invention rule.
- **Still open in R5.** Nine Arch reveal, tour-panel loops, Kandy hover loop, Galle footer (need clips), trip-length picker and drive times (owner data).
- **Checked here:** `vite build` clean. Not checked: feel in a browser.

## R5.3 build (Pages from the road)

- **Files.** `partials/home-experiences.hbs` (`#experiences`, after Where to go), `src/js/sections/exp.js`,
  `src/data/experiences.json`, `experiences` in the `vite.config.js` context, `exp.*` keys and `data.` keys (captions, new photo alts) in `pl.json`.
- **Content.** Nine prints from photos already in `PHOTOS` (tea, Nine Arch train, waterfall, stilt fishermen, Galle Fort, elephants,
  leopard, Temple of the Tooth, Sigiriya at sunset). Each links "Tour: <title>" to the first published tour with its tag (hills, beach,
  wildlife, culture) and fires `tours:filter`. Captions only name what the photo shows.
- **Behaviour.** Native sideways scroller (touch, trackpad, keyboard focus, scroll-snap); prints rise in once and tilt toward the cursor on desktop.
- **Loops.** `experiences.json` `loop` is `null` for every print. Set it to a muted mp4 path under `public/media/` and that print plays it
  while in view (loaded on first view). Loops from doc 09 (mt3, wf2, bch, galle2, el1 ...) are not made yet.
- **Not included.** Photos for beaches/Mirissa, sunset on the coast, boats at dawn (no photo keys yet); whale watching and other
  seasonal claims wait for the owner. On-site picture credits are R6.
- **Checked here:** `vite build` clean (no missing Polish strings); headless Chromium: nine prints, prints visible, no sideways page overflow,
  "Tour:" link scrolls to the timetable, desktop and phone, no script errors.

## R5.2 build (Into the cool hills)

- **Files.** `partials/home-cool.hbs` (`#cool-hills`, after the route and clouds, before When to go),
  `src/js/sections/cool.js`, `cool.*` keys in `en.json` / `pl.json`, `hillTour` in the `vite.config.js` context,
  a `hills` sequence in `tools/make_frames.py`.
- **Chapters.** 1 mist: a fog canvas the cursor wipes away and that heals slowly; on phones it parts as you scroll.
  2 tea hills rising into cloud. 3 walk towards the waterfall: the grade cools (saturation, hue, brightness) and the
  Hill Country ticket slides in (price from `tours.json`, Add to my trip, Ask about this tour). A fog veil covers each jump between clips.
- **Frames.** `public/media/hills/d/` (94 frames: mt3, tea2, wf1) and `m/` (62, cropped 9:16 from the same clips; doc 09 planned
  portrait waterfall clips wf3 / wf6, not used). Block sizes are in `SETS` in `cool.js` and `parts` in `make_frames.py`; keep equal.
  Start / end times are first guesses: trim after viewing.
- **Frames made** (94 desktop, 62 phone, in repo). To remake (needs `assets-src/video/pexels-{mt3,tea2,wf1}.mp4`, ffmpeg, cwebp): `python3 tools/make_frames.py hills`.
- **Without frames** the Unsplash tea photo stays under the fog and captions. Reduced motion or no JS: static section (photo, captions, ticket).
- **Also fixed:** handwritten captions on the dark Sigiriya and hills stages were ballpoint blue; now paper-white.
- **Checked here:** `vite build` clean; headless Chromium: all three chapters and the ticket appear on desktop and phone, no script errors.
  Not checked: real frames, fog feel, cooling grade, performance.

## R5.1 build (When to go)

- **Files.** `partials/home-season.hbs` (after the route and hills, `#season`), `src/js/sections/season.js`,
  `src/data/seasons.json`, `seasonsContext()` in `vite.config.js`, `season.*` keys in `en.json` / `pl.json`.
- **Data.** `seasons.json` is taken only from the FAQ answer "best time to visit" (Dec to Apr: west and south
  coasts, Colombo, Kandy, Hill Country; May to Sep: east coast; Cultural Triangle dry apart from Oct to Dec).
  October and November list no region, so they show "No dry region is listed" and a WhatsApp question to Shen.
  Owner to confirm or refine; new region names need a `data.<name>` key in `pl.json`.
- **Behaviour.** Without JS: a plain month list. With JS: a 12-month dial (starts on the current month) and a
  panel; month names come from `Intl` at build time (en / pl). No browser strings, so no `js.season.*` keys.
- **Not built (needs owner input).** Trip-length picker (4 / 7 / 10 / 14 days to sample route): the sample routes
  would be invented itineraries until the owner confirms stops and itineraries. Drive times on route legs: also owner data.
- **Still in R5:** Nine Arch reveal at the tours opening, tour-panel loops, Kandy hover loop, Galle footer, small touches (ticket punch/tilt, petals, stamp, "A day on tour").
- **Checked here:** `vite build` clean; headless Chromium: dial selects months, panel text correct for June and
  October, no script errors, desktop and phone.

## R4 build (Sigiriya, the way up)

- **Files.** `partials/home-climb.hbs` and `src/js/sections/climb.js` replace the old three-reasons section
  (`home-reasons.hbs`, `reasons.js` deleted; `#reasons` is now `#sigiriya`). The three reasons are the notes
  on chapters 1, 4 and 5 (the `reasons.r*` keys); new strings are `climb.*` in `en.json` and `pl.json`.
- **Chapters.** 1 approach, 2 the whole rock (+ "from the airport" tag, only when `transfers.json` has the
  Sigiriya drive time), 3 the path up (five stops, pen line, no invented rock coordinates), 4 rock face,
  5 over the edge, 6 on top (+ "See the Cultural Triangle tour", which fires `tours:filter` `culture`).
  Laterite page-wipes join them. Desktop pans the footage with the cursor in chapters 2 and 6.
- **Frames.** One sequence per device: `public/media/sig/d/` (150 frames) and `m/` (72). Chapter 3 holds a
  frame; on phones chapters 3 to 5 hold too (the notes still show). Block sizes are in `SETS` in `climb.js`
  and `parts` in `tools/make_frames.py`; keep them equal. Clip start/end times are first guesses: trim after viewing.
- **Without frames** (not made yet, Save-Data, 2G) the Unsplash photo stays under the chapters. Reduced motion
  or no JS: static section (photo, three notes, the stops list).
- **Make the frames** (needs `assets-src/video/pexels-sig{7,8,5,2,9,6}.mp4` from `tools/download_assets.py`,
  plus ffmpeg and cwebp): `python3 tools/make_frames.py sig`. State 2026-11-30: desktop 150/150, phone 54/72 (engine falls back to the nearest loaded frame, so nothing breaks, but the last phone chapter loses motion). `python3 tools/check_frames.py` reports every set.
- **Still open.** Close-up shots of stairways, frescoes and the Lion's Paw (photos or owner footage); the
  path inked on the rock itself (needs a chosen still); Polish stop names are first drafts for the proofread.
- **Checked here:** `vite build` clean (no missing Polish strings); headless Chromium: all six chapters
  appear on desktop and phone, no script errors. Not checked: real frames, feel, Lighthouse.

## R3.5 tracker

| Step | What | Status |
|------|------|--------|
| 1 | Data model (`tours.json`, `transfers.json`, `business.json`) + docs | Done 2026-11-30 |
| 2 | Trip slip core: store, WhatsApp message builder, pinned tab, header "Plan my tour" | Done 2026-11-30 (review pending) |
| 3 | Arrivals section + transfer slip | Done 2026-11-30 (review pending) |
| 4 | Tours timetable, luggage-tag filters, in-ticket itinerary | Done 2026-11-30 (review pending) |
| 5 | Where to go, route stops, Udawalawe wired to the slip; price confidence block; How it works merged into the slip; basics folded into the FAQ | Done 2026-11-30 (review pending) |

## Polish tracker

| Phase | What | Status |
|-------|------|--------|
| P1 | Shell: `src/i18n/`, `/pl/index.html`, head, header, menu, footer, hero, trip slip | Done 2026-11-30 (review pending) |
| P2 | Remaining sections, data overlays, browser strings | Done 2026-11-30 (review pending) |
| P3 | JSON-LD, indexable, hreflang, proofread | Built 2026-11-30 (review pending); proofread outstanding |

## Polish build (P1)

- **Files.** `src/i18n/en.json` (source of truth) and `pl.json`. Templates use
  `{{t 'key' name=value}}` (`{name}` placeholders); data strings from `business.json` use
  `{{tr value}}` and the `data.<English text>` keys. A missing Polish key falls back to English
  and prints `[i18n] missing pl string: ...` at build time; **P2 is done when a build prints none**.
- **Browser strings.** Keys starting `js.` in `pl.json` are embedded in the page
  (`<script data-i18n>`, prefix dropped) and read with `t()` / `tn()` from `src/js/lib/i18n.js`.
  English stays in the code as the default, so `en.json` has no `js.` keys. Polish plurals
  (one / few / many) go through `tn()`.
- **Pages.** `index.html` and `pl/index.html` are two shells around `partials/home-page.hbs`; the
  page's `lang` in `pages` (`vite.config.js`) selects the language. Header has a PL / EN link.
- **Indexing (P3).** `/pl/` is `index: true`. Canonical, `og:url` and hreflang pairs (en, pl, x-default)
  render only when `business.domain` is set, so they appear once the owner confirms the domain.
- **WhatsApp stays English.** The message the slip sends, and the quote links, stay in English so
  Shen can read them (the price words inside it use the English strings). Ask the owner whether he
  can read Polish; if yes, add a Polish message variant in P2.
- **Not yet Polish on `/pl/`:** the SEO JSON-LD (P3). Everything visible is translated; `vite build`
  prints no `[i18n] missing pl string` lines.

## Polish build (P3)

- **SEO.** Title "Sri Lanka: wycieczki z kierowcą-przewodnikiem | Shen Tours" (58 chars), description 150
  chars, H1 "Sri Lanka: prywatne wycieczki / z lokalnym kierowcą-przewodnikiem" (targets "wycieczka sri lanka",
  "sri lanka wycieczki", "sri lanka wakacje" from doc 09).
- **JSON-LD.** `jsonLd()` takes the language: Polish `ItemList` / `TouristTrip` names and descriptions
  (`ld.*` keys, plural-aware days and nights) and a Polish `FAQPage`, with `inLanguage`. English output unchanged.
- **Overflow fixes.** Polish hero title scaled to 0.8x (mobile) / 0.66x (desktop, one line each), reasons title
  scaled with a wider measure, header "Zaplanuj podróż" button hidden below 400px, and shared grid fixes
  (`minmax(0, 1fr)` on the arrivals grid, transfer slip, trip form and tailor-made block; menu links wrap)
  that also cut the English page's sideways overflow at 360px. The "Drive time:" label on phone board rows is now
  translated (`data-time-label`).
- **Still to do.** Native-speaker proofread of all Polish strings; confirm the domain (turns on canonical and
  hreflang); sitemap / robots arrive with Draft 2.

## Polish build (P2)

- **Template keys.** Every section partial uses `{{t 'key'}}`. Plurals: `{{tn 'tours.days' n}}` picks
  `key.one / key.other` (en) or `key.one / key.few / key.many` (pl); `{n}` is the count and other
  `name=value` pairs fill `{name}`.
- **Data overlays.** Strings from `src/data/*.json` are translated by their English text with the
  `data.<English text>` keys in `pl.json`, through `{{tr x}}` in templates or inside `context()`
  (FAQ, tour filter labels, drive times, photo alts). A missing one warns at build time. When the
  owner fills a new data string (itinerary, stops, cancellation, reply time, a new tour or FAQ), add its
  Polish `data.` key. Place names (Sigiriya, Kandy ...) have identity keys.
- **Strings built in `vite.config.js`** (Hotels included, Car / Van, "Ask for a price", stat labels,
  "N tours stop here") use `tk()` / `tkn()` with normal keys.
- **Trip slip stays English for Shen.** Add buttons keep English `data-trip-title` / `data-trip-detail`
  (they go into the WhatsApp message) and add `data-trip-ui-title` / `data-trip-ui-detail` for what the
  visitor sees. The store keeps `uiTitle` / `uiDetail` only when they differ. Transfers from the
  Arrivals slip do the same.
- **Browser strings added:** `js.arr.*` (slip labels, route text, people / bags plurals) and
  `js.tours.count*`.
- **Open:** native-speaker proofread of every Polish string (P3); Polish WhatsApp variant only if Shen
  reads Polish; Polish names for tours and regions are literal first drafts.

## Trip slip (built in step 2)

- Store and message builder: `src/js/lib/trip.js` (localStorage key `shen-trip-v1`; name, date,
  people, hotel and flight are saved in the visitor's browser only). All visitor-facing strings are
  in its `STR` object, ready for Polish.
- UI: `src/js/sections/trip.js` + `partials/trip-slip.hbs` (pinned tab and a native `<dialog>`:
  side sheet on desktop, bottom sheet on phones). Header "Plan my tour" opens it (WhatsApp link
  without JS).
- Any bookable thing is a button: `class="trip-add" data-trip-add aria-pressed="false"` with
  `data-trip-id` (unique, e.g. `tour:slug`, `transfer:cmb-sigiriya`), `data-trip-kind`
  (`tour` | `transfer` | `stop` | `safari`), `data-trip-title`, optional `data-trip-detail`,
  `data-trip-price` (cents, omit for "Ask for a price") and `data-trip-basis`
  (`per_person` | `per_vehicle`). Clicking toggles it; the label updates by itself.
- Total = "from" prices: per-person items x party size, per-vehicle items once, plus "N to price".
- Items can carry fixed totals for a party of 1 or 2 (`data-trip-tier-1`, `data-trip-tier-2`, cents);
  the slip total uses them when the party size matches, else per person x people.

## Arrivals (built in step 3)

- Section `#transfers` right after the hero: `partials/home-arrivals.hbs`,
  `src/js/sections/arrivals.js`; rows come from `transfers.json` via `transfersContext()` in
  `vite.config.js`. Also a "Airport transfers" link in the menu.
- Board: flip-letter rows (To · Drive time · Price). The text is plain in the HTML; letters shuffle
  into place once when the board scrolls into view (skipped with reduced motion). Unknown drive
  time shows "On request", unconfirmed price "Ask for a price".
- Transfer slip (needs JS; without it a WhatsApp link shows instead): pick a row, choose Arrival or
  Departure, hotel or town, date, time, flight number, people, bags. "Add transfer to my trip" puts
  one item on the trip slip (`transfer:<route>:<direction>:<date>`, per vehicle: car price up to
  3 people, van price above) and fills the slip's shared date, hotel, flight and people only if
  those are still empty. The trip item `detail` limit is now 200 characters.

## Timetable (built in step 4)

- `partials/home-tours.hbs` + `src/js/sections/tours.js`. Each ticket is now an `<article>` with a
  stub inside: start time, stops and hotels (each shown only when the data has it), price for 1
  and for 2 people ("Ask for a price" until `pricing.tiers` is filled), an **Itinerary** drawer
  (`<details>`; real `itinerary` entries, otherwise "Ask for the itinerary" on WhatsApp), **Add to
  my trip** and "Ask about this tour".
- Filter tags (JS only): All, Day trips (1 day), 2–3 days, Round tours (4+ days), Wildlife, Culture,
  Hills, Beach. Defined in `TOUR_FILTERS` in `vite.config.js`; a tag appears only when at least one
  published tour matches, so Day trips and 2–3 days show up by themselves once those tours exist.
  "Hills" is an addition to the original list so Hill Country has a tag.
- Other sections filter the timetable with
  `document.dispatchEvent(new CustomEvent('tours:filter', { detail: { key: 'culture' } }))`
  (step 5 uses this for "N tours stop here").
- Still unconfirmed, so not shown: start times, stops, hotels, 1 / 2 people prices, itineraries.

## Step 5: what changed

- **Route stops** (`partials/home-route.hbs`): the stop card's button is now "Add to my trip"
  (`stop:<slug>`, kind `stop`). Stops carry no price, so the slip shows "route stop" and they are
  left out of "N to price". The card is cloned from a `<template>`, so `route.js` fires
  `trip:sync` and `trip.js` re-syncs every add button.
- **Udawalawe**: "Add to my trip" (`safari:udawalawe`) plus a secondary "or ask Shen first" link.
- **Where to go**: each destination shows "N tours stop here" (JS only), which fires
  `tours:filter` with key `stop-<slug>` and scrolls to the timetable. The count comes from
  `tours.json` `stops`, which is empty for all five tours, so **no button shows until the owner
  confirms the stops**. The timetable count reads "N tours stopping at Kandy".
- **What you pay** (`#price`, `partials/home-price.hbs`, replaces How it works): a worked example
  (2 people x 7 days x the from-rate, computed in `vite.config.js` from
  `business.fromPricePerPersonPerDay`), included / not included (from the FAQ), and payment,
  cancellation and reply time, each shown only when `business.booking` has it, else an "Ask Shen"
  WhatsApp link. The tailor-made teaser moved here. Menu link: "What you pay".
- **How it works** is now three steps at the top of the empty trip slip (`.trip-steps`);
  `home-how.hbs` and `how.js` are deleted.
- **Basics checklist** removed: its three topics (best time, when to book, visa) were already in
  `faqs.json`. `home-basics.hbs` is deleted.

## Data model (R3.5)

All money is in minor units (cents); `null` renders as "Ask for a price", never a number.

- `tours.json`, added per tour: `tags` (`culture`, `hills`, `beach`, `wildlife`; owner to confirm),
  `startTime`, `hotelsIncluded`, `stops` (destination slugs), `itinerary` (list of
  `{ "title", "text" }`; empty = "Ask for itinerary"). `pricing.tiers` takes
  `{ "people": 1 | 2, "total": cents }`; `pricing.from` stays per person. Timetable filters derive
  duration from `durationDays`: day trips = 1, 2–3 days, round = 4+.
- `transfers.json` (new): `routes[]` with `from`, `to`, `destination` (slug), `driveTime`,
  `prices: { car, van }` per vehicle, `confirmed`; `extras` (flight tracking, name board, tolls,
  child seats) are all `null` until the owner confirms. Only CMB → Sigiriya has a drive time.
  Routes are placeholders; `confirmed: false` rows never show a price.
- `business.json`, added: `vehicles` (car 1–3, van 4–12, from the live FAQ) and `booking`
  (`mode`, `depositPercent`, `balanceDueDaysBefore`, `cancellation`, `replyTime`; all `null` but
  `mode`).

## Owner checklist (one message)

Transfer routes with prices and drive times, and which extras are true (flight tracking, name
board, tolls, child seats) · day trips and 2–3 day tours with prices (1 person, 2 people, per
person), start times, itineraries, and whether hotels are included · destinations each round tour
visits · review links (Google, TripAdvisor) · SLTDA number, legal name, email, domain · vehicle
and guide photos, guide languages, Polish speaker? · WhatsApp reply time · payment and
cancellation terms · prices in EUR/PLN? · Shen's handwritten notes, quote, own footage
(Polonnaruwa, Yala, Udawalawe).

## Inner pages: notes from dimtourssrilanka.com (parked until the homepage is done)

- **Tour detail:** breadcrumb, tags, places, start time; price for 1 / 2 people + extra person;
  3-photo gallery with lightbox; overview; day-by-day plan (morning/afternoon/evening);
  included/excluded; booking box (date, adults, children, name, pickup hotel, live total →
  WhatsApp); sticky bottom price bar on phones; trust box; "You may also like"; JSON-LD
  TouristTrip + Product/Offer + BreadcrumbList.
- **Tours list:** 35 tours; filters by destination, type, duration + category chips; filters in
  the URL (`?category=day`, `?q=Kandy`); "N tour packages available".
- **Tailor-made planner:** 4 steps — dates → group and vehicle → interests → contact and daily
  budget — with a live summary, sent on WhatsApp; promises a reply time.
- **Reviews:** Google and TripAdvisor ratings, filter by source, "Write a review".
- **Payment terms:** steps (their example: 30 % deposit, balance 7 days before), cancellation
  charges, group rules, disclaimers. Shen's own terms needed.
- Also about, contact, gallery. Our build: tour pages generated from `tours.json` at build time,
  sharing the trip slip, price calculator and WhatsApp message builder with the homepage.

## Homepage v2: tour-operator layout (built 2026-11-30)

Order: hero (film kept, new overlay + booking box) → trust strip → booking board (#book: airport
transfer, car for a day, town to town) → tour cards (#tours, filters, itinerary quick view) →
Sigiriya climb (film kept, new cards) → destinations (#destinations, timetable design) → how
booking works (#how) → driver-guide + reviews (#guide) → before you land (#before) → FAQ → footer CTA.
Header: desktop nav + Tours panel; phones: bottom action bar.

- Facts added from ceylonshentours.com (read 2026-11-30): tour summaries, highlights, day titles,
  group sizes, difficulty; transfer services, promises and the 4 vehicles; destination guides;
  two guest reviews (excerpts, cuts marked …); Tripadvisor + Facebook URLs; reply time 2–3 hours.
- Photos are self-hosted (`tools/make_images.py` → public/media/img); hover / in-view loops from
  `tools/make_loops.py` → public/media/loops. Credits for every Wikimedia photo used.
- Moved off the homepage, kept in `parked/` for inner pages (see parked/README.md).
- Old CSS for parked sections is still in main.css: remove when the inner pages are built.
- Still needed from the owner: transfer prices and drive times (only Sigiriya ≈ 4 h), prices for
  1 and 2 people, start times, SLTDA number, payment and cancellation terms, real photos of Shen,
  the guides and the car, a photo-checked Mirror wall credit, Polish proofreading of all v2 text.
