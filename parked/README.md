# Parked homepage sections

Moved off the homepage in the v2 layout (doc 12). They are kept for the inner pages they now
belong to and are not built or loaded:

| Partial / module | Goes to |
|---|---|
| home-cool + cool.js (cool-hills film) | Destinations › Hill Country page |
| home-safari + herd.js (Udawalawe herd film) | Wildlife tour page |
| home-route + route.js (route map) | Tour detail pages, Plan my trip |
| home-season + season.js (month wheel) | Travel info (as the month-by-region chart) |
| home-experiences + exp.js, home-where + where.js | Destination pages |
| home-guide + guide.js, home-numbers + numbers.js | About |
| home-journal + journal.js | Reviews |
| home-price | Payment and terms |
| home-offers + offers.js | Offers (now badges in the tour section) |
| home-tours (timetable) | Its design lives on in partials/h-dest.hbs |
| home-arrivals + arrivals.js | Replaced by partials/h-book.hbs (delete when no longer needed) |

To bring one back, move the partial into `partials/` and the module into `src/js/sections/`.
