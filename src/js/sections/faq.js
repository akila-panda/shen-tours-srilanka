import { ScrollTrigger } from '../motion.js';

// FAQ: the first five questions show; the rest wait behind "Show all" (all show without JS).
export function init(section) {
  const more = [...section.querySelectorAll('[data-faq-more]')];
  const btn = section.querySelector('[data-faq-show]');
  if (!more.length || !btn) return;
  more.forEach((el) => (el.hidden = true));
  btn.hidden = false;
  btn.addEventListener('click', () => {
    more.forEach((el) => (el.hidden = false));
    btn.remove();
    more[0].querySelector('summary')?.focus();
    ScrollTrigger.refresh();
  });
}
