import '../styles/main.css';
import { ScrollTrigger } from './motion.js';
import { initEnquiry } from './lib/enquiry.js';
import { initLoops } from './lib/loops.js';
import { initCurtain } from './lib/curtain.js';

initCurtain();

// One module per section (src/js/sections/), each exporting init(). Homepage sections ship in the
// main bundle; inner-page sections load as their own chunks so the homepage stays in its JS budget.
// Sections initialise in page order: ScrollTrigger needs pins higher on the page created before
// the triggers below them, or those triggers measure the wrong positions.
const eager = import.meta.glob(
  './sections/{header,footer,heromap,trust,tours,dest,before,climb,trip,faq,book}.js',
  { eager: true },
);
const lazy = import.meta.glob([
  './sections/*.js',
  '!./sections/{header,footer,heromap,trust,tours,dest,before,climb,trip,faq,book}.js',
]);
const nameOf = (path) => path.split('/').pop().replace('.js', '');
const eagerBy = Object.fromEntries(Object.entries(eager).map(([p, m]) => [nameOf(p), m]));
const lazyBy = Object.fromEntries(Object.entries(lazy).map(([p, load]) => [nameOf(p), load]));

const sections = [...document.querySelectorAll('[data-section]')];
const mods = await Promise.all(
  sections.map((el) => eagerBy[el.dataset.section] ?? lazyBy[el.dataset.section]?.()),
);
sections.forEach((el, i) => {
  if (typeof mods[i]?.init === 'function') mods[i].init(el);
});

// WhatsApp enquiry forms (hero booking box, booking board).
document.querySelectorAll('[data-enquiry]').forEach((f) => {
  f._enquiry = initEnquiry(f);
});

// Hover / in-view loops on tour cards and destination photos.
initLoops();

// Header and other early modules create triggers before the hero's pin exists; sorting by start
// position lets the pin's extra scroll push the later triggers down.
ScrollTrigger.sort();
ScrollTrigger.refresh();
