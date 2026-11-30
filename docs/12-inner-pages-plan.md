# 12 — Inner pages plan (v2)

Status 2026-11-30. Homepage v2 is done (doc 11). This plan builds every inner page on the same
system: Road Book brand, v2 kit (`src/styles/v2.css`), real facts only (`src/data/`), en + pl.

## Inspiration, and what we take from it

- **Dimtours tour page** (dimtourssrilanka.com/tours/kandy-2-days-tour): badges, price box with
  per-group prices, gallery, day-by-day accordion, included / not included, booking form with
  steppers, phone price bar, related tours. We keep the information, not the look.
- **Baymard tours research**: the route / meeting-point map must be visible on the tour page, not
  behind "Book"; itinerary, inclusions, price logic and cancellation belong on the detail page.
- **Award sites (Awwwards travel: Hedwig, Reverie Safaris, armenia.travel, Trawelt)**: full-bleed
  film openings, editorial type, scroll-driven chapters, generous photography, restraint in UI.
- **Component libraries** (Aceternity, Magic UI, Motion Primitives, React Bits, Origin UI): sticky
  scroll reveal → itinerary timeline; morphing dialog → gallery viewer; number ticker → price
  estimate; animated tabs → page sub-nav; text reveal → page titles; bento → media sheets. Rebuilt
  in vanilla JS + GSAP (SplitText, Flip, DrawSVG, ScrollTrigger), never pulled in as React.

## Shared system (P0)

- **Page generator** (vite.config.js): one template per page type renders every tour, area and
  place page from data, en + pl, with its SEO row, JSON-LD and a `sitemap.xml`.
- **Page openings**: `film` (frame scrub, short pin), `loop` (full-bleed clip), `photo`.
  Title reveals line by line; breadcrumbs; fact strip.
- **Sub-nav**: sticky in-page tabs (Overview · Route · Days · Price · FAQ) with an ink underline
  that slides to the section in view.
- **Fare ticket**: sticky price card (desktop rail) with people stepper, date, live estimate where
  the price is confirmed, WhatsApp send, Add to my trip. Phones: a price bar replaces the action bar.
- **Contact sheet + viewer**: bento of photos and clips; opens a full-screen viewer (swipe, keys,
  clips play inside).
- **Route line**: SVG map of Sri Lanka with the tour's stops; the line draws as you scroll
  (DrawSVG), the stops light up with the matching day.
- **Day timeline**: sticky media panel that swaps photo/clip per day while the days scroll.
- **Month strip**: 12 months with good months filled, from data.
- **Pairs well with**: tour cards (homepage component).
- Header links point at real pages once each exists; homepage quick view links to the full page.

## Pages

| Phase | Page | Opening | Key parts |
|---|---|---|---|
| P1 | Tour detail ×5 `/tours/{slug}/` | loop (tour clip) | facts, sub-nav, overview + who it suits, route line, day timeline, highlights, included / not, fare ticket, contact sheet, offers, FAQ, reviews, pairs well with |
| P2 | Airport transfers `/airport-transfers/` | road film | booking board, route table (car / van, "Ask" until confirmed), "when you land" four-step scroll, vehicles, transfer FAQ |
| P3 | All tours `/tours/` | photo mosaic | filters (type, days, theme, travel month), sort, cards, compare-free and simple |
| P4 | Destinations hub `/destinations/` + places ×9 `/destinations/{slug}/` | loop per place | map with pins, area tabs; place page: month strip, stay, sights, gallery, tours that go there, nearby places |
| P5 | Plan my trip `/plan-my-trip/` | photo | pick places on the map, days per stop, live estimate ($65 pp/day for 7+ days, under-12s free), send on WhatsApp, shares the trip slip |
| P6 | Travel info `/travel-info/` | fog clip | month-by-region chart, basics, visa link, full FAQ |
| P7 | About `/about/`, Reviews `/reviews/`, Contact `/contact/`, Payment and terms `/payment-terms/` | photo / loop | team, vehicles, numbers; reviews + links; channels, hours, map link; terms ("Ask" until confirmed) |
| P8 | 404, robots.txt, sitemap.xml | — | — |
| P9 | Polish pages, checks | — | proofread, a11y, Lighthouse, real phone, remove parked CSS |

The parked films come back on inner pages: cool hills → Hill Country tour, Udawalawe herd →
Wildlife tour, route map → tour route lines.

## Owner data still needed

Prices for 1 and 2 people, start times, hotels included or not, transfer prices and drive times,
SLTDA number, legal name, deposit and cancellation terms, team and vehicle photos, legal text,
more written reviews and the guest videos. Until then: "Ask" or hidden, never invented.

## Status (2026-11-30)

Built: P0–P8 (all pages above, en + pl, 404, sitemap.xml), plus the preloader (first visit per
session) and the iris page transition (`src/js/lib/curtain.js`). Homepage hero sharpness fixed
with HD settle frames. Remaining (P9): native Polish proofread, automated a11y run (needs
Playwright), Lighthouse on a real connection, real phone test, removing parked CSS, owner data.

## Added 2026-11-30 (second pass)

Booking request page (`/book/`), privacy policy and terms of service (drafts), guides hub + three
guides, day trips hub + four towns, Polish 404, a share image for every page
(`tools/make_og.py`), road-accurate route maps (`tools/fetch_geo.py`), planner on real roads.
