# 13 — Demo data to confirm with the owner

Added 2026-11-30 so every package and page shows complete details in the client demo. Each value
below is a researched or derived placeholder, marked `_demo` in its data file. Confirm or replace
them with the owner, then remove the `_demo` notes.

| Where | Field | Demo value | How it was set |
|---|---|---|---|
| `src/data/tours.json` | Price for 1 person | ≈ 1.6 × the per-person "from" price | Market pattern: solo travellers pay the vehicle alone (TourRadar, Travelocity listings) |
| `src/data/tours.json` | Price for 2 people | 2 × the per-person "from" price | The live site's per-person price, for two |
| `src/data/tours.json` | Start time | "When you land (airport pickup)" | Every itinerary starts with an airport pickup |
| `src/data/transfers.json` | Car / van price per route | ≈ $0.50 per km by car (min $25), van 1.4× | Lakpura airport–Kandy fares ($50–64 per car) |
| `src/data/transfers.json` | Drive times | Sigiriya 4 h, Kandy 3 h, Galle 2.5 h, Udawalawe 4 h, Yala 5 h (live site); Polonnaruwa 5 h, Minneriya 4.5 h (derived) | Live-site itineraries |
| `src/data/destinations.json` | Polonnaruwa, Minneriya, Udawalawe, Yala: tagline, text, stay, best months, sights | General park and site facts | UNESCO / Department of Wildlife Conservation; Yala Block 1 closure Sep–Oct |

Facts, not demo: hotels are not included (live site), road distances (OpenStreetMap via OSRM).
