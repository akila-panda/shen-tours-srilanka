# 14 — WordPress plugin: roadmap and checklist

Status: **Development done; ready to install on the real site** (2026-12-09). Remaining work needs the live host, a Polish proofread and owner data (see Phase 6 and Open items).

The site moves to WordPress as one custom plugin, **Shen Tours**, with a shortcode per page. It
follows the structure of the eligible-vehicles plugin (GarageApex): one main file, one file per
job in `includes/`, a common prefix, server-rendered shortcodes, page-gated assets, rewrite rules
for detail URLs, a settings page, Yoast / Rank Math hooks, JSON-LD and a sitemap.

Tick items as they land (`- [x]`) and add a line to the progress log at the bottom.

---

## Decisions

| Topic | Decision |
|---|---|
| Page builder and theme | Elementor (free) with Hello Elementor. Shen pages use Elementor's **Canvas** template, so the theme adds no header or footer. |
| How a page is built | One Elementor Shortcode widget, one page shortcode (`[shen_home]`). Section shortcodes also exist for mixing with Elementor content. |
| Header, footer, preloader, iris | Added automatically on any page that uses a Shen shortcode. Never placed by hand. |
| Content (tours, places, day trips, guides, reviews) | Ships inside the plugin as the current JSON data. No editing in wp-admin for now. |
| Business facts | Built from `business.json`; Settings › Business details overrides WhatsApp, phone, social links and the four "from" prices, swapped in when a page is printed (body and SEO meta). |
| Photos (52) | Uploaded by hand to the Media Library; links pasted on the plugin's **Images** page. |
| Scroll frames and loops (~700 frames, ~33 clips, 72 MB) | One **media pack** folder uploaded once to `wp-content/uploads/shen-media/`; one URL field plus a Check button. Missing pack falls back to stills. |
| Polish | Pages created by hand under `/pl/` with the same shortcodes. The plugin reads the language from the page address and uses `src/i18n/pl.json`. No translation plugin. |
| Booking | Posts to the plugin's own REST endpoint (nonce, honeypot, rate limit), sent with `wp_mail`, saved as a "Booking request" in wp-admin. |
| Styles | Everything scoped under a `.shen` wrapper; no Tailwind preflight leaking into Elementor or the theme. |
| Front-end code | The existing JS (GSAP, Lenis) and CSS, built by Vite into the plugin's `assets/`, loaded per shortcode from the Vite manifest. |
| Rendering | Pages are prepared at build time (`npm run build:wp`): Vite renders every page in `en` and `pl`, `tools/wp-export.mjs` stores each body and head as a fragment, and the shortcode prints it. PHP swaps photo tokens, media-pack and brand paths, and adds the home path when WordPress runs in a subfolder. No template is rewritten in PHP. |
| Where the plugin lives | This repo, `wordpress/shen-tours/`, so it reuses the data, strings and build. A script zips it for upload. |

---

## Plugin layout

```
wordpress/shen-tours/
  shen-tours.php              plugin header, constants, requires
  includes/
    settings.php              settings page: page mapping, business facts, booking email
    images.php                Images page: 52 photo rows, media pack field
    assets.php                Vite manifest reader, per-shortcode enqueue
    i18n.php                  en/pl dictionaries, language from the URL, t()/tn()/tr()
    data.php                  JSON loaders (tours, destinations, places, seasons ...)
    helpers.php               money, photo (srcset via attachment ID), month ranges, maps maths
    chrome.php                header, footer, preloader, iris injection
    routing.php               /tours/{slug}/, /destinations/{slug}/, /day-trips/{slug}/, /guides/{slug}/
    shortcodes/*.php          one file per page or section
    booking.php               REST endpoint, wp_mail, "Booking request" post type
    seo.php                   titles, descriptions, canonical, robots (Yoast / Rank Math / fallback)
    schema.php                JSON-LD
    sitemap.php               sitemap (and Rank Math hook)
  templates/                  PHP versions of partials/*.hbs
  data/                       copied from src/data at build time
  languages/                  en.json, pl.json copied at build time
  assets/dist/                Vite output + manifest.json
```

## Shortcodes

| Page | Shortcode | Detail route |
|---|---|---|
| Home | `[shen_home]` | — |
| All tours | `[shen_tours]` | — |
| Tour detail | `[shen_tour]` | `/tours/{slug}/` |
| Airport transfers | `[shen_transfers]` | — |
| Destinations hub | `[shen_destinations]` | — |
| Destination | `[shen_destination]` | `/destinations/{slug}/` |
| Day trips hub | `[shen_daytrips]` | — |
| Day trip (town) | `[shen_daytrip]` | `/day-trips/{slug}/` |
| Plan my trip | `[shen_plan]` | — |
| Booking request | `[shen_book]` | — |
| Travel info | `[shen_travel_info]` | — |
| Travel guides hub | `[shen_guides]` | — |
| Travel guide | `[shen_guide]` | `/guides/{slug}/` |
| About | `[shen_about]` | — |
| Reviews | `[shen_reviews]` | — |
| Contact | `[shen_contact]` | — |
| Payment and terms | `[shen_terms]` | — |
| Privacy policy | `[shen_privacy]` | — |
| Terms of service | `[shen_tos]` | — |
| 404 | `[shen_404]` (or automatic) | — |

Section shortcodes (homepage): `[shen_hero_map]`, `[shen_trust]`, `[shen_booking_board]`,
`[shen_passport]`, `[shen_climb]`, `[shen_reel]`, `[shen_how]`, `[shen_guide_team]`,
`[shen_before]`, `[shen_faq]`.

---

## Phase 1 — Foundation

Result: a Canvas page with `[shen_home]` (empty body for now) shows the real header, footer,
preloader and iris, styled, in English and Polish.

- [x] Plugin skeleton in `wordpress/shen-tours/` (header, constants, requires, activation / deactivation)
- [x] Build: Vite outputs into `assets/dist/` with a manifest; npm script copies data + strings and zips the plugin
- [x] Asset loader: enqueue CSS/JS only on pages with a Shen shortcode; fonts from Google Fonts
- [x] Style isolation: Hello Elementor and block styles dropped on Shen pages; Elementor padding reset
- [x] i18n: load `en.json` / `pl.json`; language from `/pl/` in the URL; `t()`, `tn()`, `tr()`
- [x] Settings page: media pack folder + check, booking email, list of pages to create (slugs, ✓ / missing)
- [x] Rewrite rules flushed when page mapping changes
- [x] Images page: grouped rows (preview, name, where used, URL, Media Library button, alt)
- [x] Images page: "38 of 52 set" counter, Show missing only, search, red flag for broken links
- [x] Images page: Export / Import of all links (JSON)
- [x] Photo helper: link → attachment ID → WordPress srcset; neutral placeholder when unset
- [x] Media pack: folder URL field, Check button, still-photo fallback
- [x] Header, footer, preloader, iris injected on Shen pages (Canvas template)
- [x] Language switch links EN ⇄ PL between mapped pages
- [x] Test on a clean WordPress + Elementor + Hello Elementor install (local)

## Phase 2 — Homepage

Result: `[shen_home]` matches the current homepage.

- [x] Living Map hero (pins, routes, van, rotating quotes, clock)
- [x] Road marquee (trust)
- [x] Airport booking board
- [x] Plan your Sri Lanka passport (months, stamps, hints, suggestion, tray, map, tour cards, quick views)
- [x] Sigiriya climb (scroll frames from the media pack)
- [x] Reel, How it works, Guide team, Before you land, FAQ
- [x] Trip slip
- [x] Section shortcodes work on their own
- [x] Polish homepage
- [x] JS budget check (homepage 87.9 KB gzip, same bundle as the static site)

## Phase 3 — Tour, destination and day-trip pages

- [x] Routing for `/tours/{slug}/`, `/destinations/{slug}/`, `/day-trips/{slug}/` (+ `/pl/` versions); unknown slug → 404
- [x] Tour page: opening, sub-nav, overview, route map (day legs, zoom, replay), day by day, included, gallery, FAQ, fare box
- [x] Destination page: map with ring and nearby stamps, months, sights, gallery, tours that go there
- [x] Destinations hub with area zoom
- [x] Day trips hub and town pages with distance rings
- [x] All tours page with filters

## Phase 4 — Booking flow

- [x] `[shen_book]` with prefill from `?tour`, `?places`, `?nights`, `?month`, `?date`, `?adults`, `?kids`
- [x] REST endpoint: nonce, honeypot, rate limit, validation
- [x] Email to Shen (`wp_mail`, Reply-To = visitor) and a short confirmation email to the visitor (en/pl, can be turned off)
- [x] "Booking request" post type in wp-admin (read-only list + detail)
- [x] Confirmation panel after sending
- [x] Plan my trip (planner) with passport prefill
- [x] Airport transfers page
- [x] All "Request a booking" links point at the mapped booking page

## Phase 5 — Remaining pages

- [x] Travel info (season map, chart, basics, FAQ)
- [x] Travel guides hub and guide pages
- [x] About, Reviews, Contact
- [x] Payment and terms, Privacy policy, Terms of service (drafts until confirmed)
- [x] 404 (English and Polish)

## Phase 6 — SEO, Polish and launch

- [x] Titles, descriptions, canonical, robots via Yoast / Rank Math filters, with a fallback when neither is active
- [x] hreflang pairs EN ⇄ PL
- [x] JSON-LD (TravelAgency, Product/Trip, BreadcrumbList, FAQPage, ItemList)
- [x] Sitemap (own route + Rank Math hook)
- [x] Share images (Open Graph) per page
- [ ] Polish pages created and checked; native proofread of `pl.json`
- [ ] Performance pass (Lighthouse on a real connection), accessibility pass
- [ ] Owner data from `13-demo-data-to-confirm.md` filled in
- [ ] Launch checklist: permalinks, caching plugin rules, email deliverability test, backups

---

## Open items

**Needs the live host**
- Install: `wordpress/build/shen-tours.zip` (plugin), `wordpress/build/shen-media.zip` (unzip to `wp-content/uploads/shen-media/`), then Shen Tours › Help.
- Send a test booking: both emails (Shen, visitor) arrive and the request is listed under Booking requests.
- SEO plugin choice (Yoast or Rank Math) and submit `/shen-sitemap.xml`.
- Caching plugin: exclude `/wp-json/shen/v1/booking`.

**Checked in Playground**: homepage, tour pages, destination pages, `/pl/` pages, booking prefill + endpoint, 404, Images, Settings, Create missing pages, business-detail swaps, section shortcodes. 25 pages and 129 files load.

**Not yet clicked through in WordPress**: day-trip town pages, guide pages, About / Reviews / Contact / legal pages, the Sigiriya climb animation with the media pack, phone layout. They are the same prepared pages as the static site, so issues are unlikely, but check them once on the live site.

**Needs the owner**: Polish proofread of `src/i18n/pl.json`; data in `13-demo-data-to-confirm.md` (demo prices, legal drafts, booking terms, email, domain).

**Updating content**: edit the project, `npm run build:wp`, upload the new `shen-tours.zip` (settings, images and booking requests are kept).

## Progress log

| Date | Phase | Change |
|---|---|---|
| 2026-12-09 | 2 | **Section shortcodes** (10 homepage sections; header/footer added once via `wp_body_open` / `wp_footer`; page keeps its own WP/SEO title). **Help** admin page with setup steps. Tested in Playground on a mixed Elementor page. |
| 2026-12-09 | 1 | **Create missing pages** button (all en + pl pages on Canvas, front page, permalinks). **Business details** in Settings (WhatsApp, phone, socials, from-prices incl. planner rate and worked example). Tested in Playground: 17 pages created, WhatsApp/price swaps on body and meta. |
| 2026-12-09 | 4 | Visitor confirmation email (language from the sending page, switch in Settings). Elementor's Roboto fonts dropped on Shen pages. Sweep: 25 pages (en/pl, tours, destinations) and 129 files all 200. |
| 2026-12-09 | test | Playground (Elementor + Hello Elementor): homepage, tour page, `/pl/book/` prefill, booking endpoint (200), 404 for unknown slugs, Images page all work. Fixed relative brand/media paths, dropped Hello Elementor and block styles on Shen pages (they beat our layered CSS), grouped images by most prominent page, 404 title. |
| 2026-12-09 | 4, 6 | Booking REST endpoint (`/wp-json/shen/v1/booking`: honeypot, 5 per 10 min per IP, `wp_mail` with Reply-To, saved as Booking request). SEO head from build-time meta (title, description, robots, canonical, hreflang, OG, JSON-LD; Yoast / Rank Math filters). `/shen-sitemap.xml`. Share images moved to the media pack (plugin zip 2.3 MB, media pack 102 MB). |
| 2026-12-08 | 1 | Plugin built: prepared pages (74), Images page (48 photos), Settings, routing, assets. `wordpress/build/shen-tours.zip` (2.3 MB) and `shen-media.zip` (92 MB). Untested in WordPress. |
| 2026-12-08 | — | Plan agreed: Elementor + Hello Elementor, Canvas pages, page shortcodes, Images page, media pack, `/pl/` pages without a translation plugin. |
