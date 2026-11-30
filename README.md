# Shen Tours Sri Lanka — website

A booking and enquiry website for tourists planning private tours in Sri Lanka with a local
driver-guide. Rebuild of [ceylonshentours.com](https://ceylonshentours.com/).

**Status (2026-11-30):** the homepage is built end to end, in English and Polish (`/pl/`):
Road Book design, route map, scroll-scrubbed hero, Book on the spot (R3.5), Sigiriya climb (R4),
season dial, cool hills, experiences strip and small touches (R5.1–5.4), and finishing work
(R6.1–6.5: picture credits, accessibility, lazy frames, Lighthouse fixes, lighter phone hero).
Reviews are pending for all of it. Open items: Sigiriya phone frames 54/72 (re-make locally),
Polish proofread and domain, Lighthouse on a real connection, owner material for R3.6 Trust,
clips for R5.5. The checklist is in [doc 11](docs/11-homepage-roadmap.md) under "Next action checklist".
Stack: plain HTML + Vite + Tailwind + GSAP + Lenis on Bun.

## Planning documents

Read these in order. Each one builds on the one before it.

| # | File | What it settles |
|---|------|-----------------|
| 0 | [docs/00-business-brief.md](docs/00-business-brief.md) | What we know about the business, and the facts we still need from the owner |
| 1 | [docs/01-competitor-research.md](docs/01-competitor-research.md) | What the 17 reference sites do, and the gaps we can win on |
| 2 | [docs/02-seo-strategy.md](docs/02-seo-strategy.md) | Keyword research (real volumes), keyword-to-page map, URL rules, schema, technical SEO |
| 3 | [docs/03-sitemap-and-pages.md](docs/03-sitemap-and-pages.md) | Every page to build, grouped by draft, with the anatomy of each template |
| 4 | [docs/04-tech-stack.md](docs/04-tech-stack.md) | Framework, Tailwind, GSAP, Lenis, hosting, performance budget |
| 5 | [docs/05-content-model-and-booking.md](docs/05-content-model-and-booking.md) | Data shape for tours/destinations and how a reservation request works |
| 6 | [docs/06-roadmap.md](docs/06-roadmap.md) | Drafts 1–4, what ships in each, and what "done" means |
| 7 | [docs/07-homepage-plan.md](docs/07-homepage-plan.md) | **Draft 1 homepage**: references, concept, section order, design system, SEO, open questions |
| 8 | [docs/08-homepage-dev-phases.md](docs/08-homepage-dev-phases.md) | **Homepage build in 7 phases**, each ending in a design review; progress tracker |
| 9 | [docs/09-road-book-immersive-plan.md](docs/09-road-book-immersive-plan.md) | **Road Book redesign + immersive scroll**: merge map, Poland market, clip choreography, phases R1–R6 |
| 10 | [docs/10-reference-board.md](docs/10-reference-board.md) | Reference board for assets and AI-generation briefs |
| 11 | [docs/11-homepage-roadmap.md](docs/11-homepage-roadmap.md) | **Current handoff**: done, next phases, decisions, data model, owner checklist |

[CLAUDE.md](CLAUDE.md) holds the working rules for anyone (human or AI) writing code here.
