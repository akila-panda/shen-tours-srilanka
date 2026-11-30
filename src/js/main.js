import '../styles/main.css';
import { ScrollTrigger } from './motion.js';
import { initEnquiry } from './lib/enquiry.js';
import { initLoops } from './lib/loops.js';
import { initCurtain } from './lib/curtain.js';

initCurtain();

// One module per homepage section (src/js/sections/), each exporting init().
// Sections initialise in page order: ScrollTrigger needs pins higher on the page created before
// the triggers below them, or those triggers measure the wrong positions.
const modules = import.meta.glob('./sections/*.js', { eager: true });
const byName = Object.fromEntries(
  Object.entries(modules).map(([path, mod]) => [path.split('/').pop().replace('.js', ''), mod]),
);

for (const el of document.querySelectorAll('[data-section]')) {
  const mod = byName[el.dataset.section];
  if (typeof mod?.init === 'function') mod.init(el);
}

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
