import { ScrollTrigger } from '../motion.js';
import { initTouches } from '../lib/touches.js';

// Destinations: the timetable pattern for places. The photo panel is position: sticky (CSS); JS
// picks the active place (crossing the middle of the screen, hovered or focused) and runs the
// area tabs. "See the tours" links are handled in header.js (tours:filter + scroll).
export function init(section) {
  const items = [...section.querySelectorAll('[data-dest-item]')];
  const photos = [...section.querySelectorAll('[data-dest-photo]')];
  const tabs = [...section.querySelectorAll('[data-dest-filter]')];
  if (!items.length) return;
  initTouches();

  let current = 0;
  // The active place's clip and photos take turns (desktop panel, not reduced motion): the clip
  // plays first (lib/loops.js), then each photo fades in, then back to the clip.
  let timer = 0;
  const cycle = () => {
    clearInterval(timer);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fig = photos[current];
    if (!fig) return;
    const video = fig.querySelector('video.loop');
    const slides = [...fig.querySelectorAll('.dest-slide')];
    if (slides.length < 2 && !video) return;
    let k = 0;
    timer = setInterval(() => {
      const steps = slides.length + (video ? 1 : 0);
      k = (k + 1) % steps;
      const onVideo = video && k === 0;
      const img = video ? slides[(k - 1 + slides.length) % slides.length] : slides[k];
      if (video) {
        video.dataset.hold = onVideo ? '' : '1';
        video.classList.toggle('is-on', onVideo);
        if (onVideo) video.play().catch(() => {});
        else video.pause();
      }
      slides.forEach((s) => s.classList.toggle('is-on', !onVideo && s === img));
      if (onVideo) slides[0]?.classList.add('is-on');
    }, 3400);
  };
  const setActive = (i) => {
    if (i === current || i < 0 || items[i].hidden) return;
    current = i;
    items.forEach((el, j) => el.classList.toggle('is-active', j === i));
    photos.forEach((el, j) => el.classList.toggle('is-active', j === i));
    cycle();
  };
  new IntersectionObserver((e) => (e[0].isIntersecting ? cycle() : clearInterval(timer))).observe(section);

  const desktop = matchMedia('(min-width: 900px)');
  items.forEach((item, i) => {
    ScrollTrigger.create({
      trigger: item,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => self.isActive && desktop.matches && setActive(i),
    });
    item.addEventListener('pointerenter', () => desktop.matches && setActive(i));
    item.addEventListener('focusin', () => setActive(i));
  });

  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      const key = tab.dataset.destFilter;
      items.forEach((el) => {
        el.hidden = key !== 'all' && el.dataset.area !== key;
      });
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      current = -1;
      setActive(items.findIndex((el) => !el.hidden));
      ScrollTrigger.refresh();
    }),
  );
}
