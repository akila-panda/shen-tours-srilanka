import { gsap } from '../motion.js';

// Preloader and iris transitions (doc 12). The inline script in <head> decides which curtain is
// up (html.is-preloading on the first visit in a session, html.iris-closed after an internal
// link). Both open with the same iris: a hole that widens from the middle of the screen while
// the aperture blades turn. Reduced motion: neither runs, links navigate normally.

const root = document.documentElement;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const maxR = () => Math.hypot(innerWidth, innerHeight);

function openIris(el, { x = 50, y = 50, delay = 0 } = {}) {
  el.style.setProperty('--x', `${x}%`);
  el.style.setProperty('--y', `${y}%`);
  const state = { r: 0, rot: 0 };
  const set = () => {
    el.style.setProperty('--r', `${state.r}px`);
    el.style.setProperty('--rot', `${state.rot}deg`);
  };
  set();
  return gsap
    .timeline({ delay })
    .to(state, { r: maxR(), rot: 90, duration: 1.05, ease: 'power3.inOut', onUpdate: set })
    .to(el.querySelector('.iris-mark, .pre-in'), { opacity: 0, scale: 0.9, duration: 0.3, ease: 'power2.in' }, 0)
    .add(() => {
      root.classList.remove('is-preloading', 'iris-closed');
      el.removeAttribute('style');
    });
}

function closeIris(el, x, y, done) {
  el.style.setProperty('--x', `${x}%`);
  el.style.setProperty('--y', `${y}%`);
  root.classList.add('iris-closing');
  const state = { r: maxR(), rot: 90 };
  const set = () => {
    el.style.setProperty('--r', `${state.r}px`);
    el.style.setProperty('--rot', `${state.rot}deg`);
  };
  set();
  gsap
    .timeline({ onComplete: done })
    .to(state, { r: 0, rot: 0, duration: 0.7, ease: 'power3.inOut', onUpdate: set })
    .fromTo(el.querySelector('.iris-mark'), { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'expo.out' }, 0.45);
}

// Resolves when the first visible picture has decoded and the web fonts are in, or after `max` ms.
function whenPainted(max) {
  const img = document.querySelector('[data-opening] img, .hero img, main img');
  const ready = Promise.all([
    document.fonts?.ready ?? Promise.resolve(),
    img ? (img.complete ? img.decode?.().catch(() => {}) : new Promise((r) => img.addEventListener('load', r, { once: true }))) : Promise.resolve(),
  ]);
  return Promise.race([ready, new Promise((r) => setTimeout(r, max))]);
}

export function initCurtain() {
  const pre = document.querySelector('[data-pre]');
  const iris = document.querySelector('[data-iris]');

  // Preloader: the road draws and the odometer counts while the page loads (min 0.9 s, max 3 s).
  if (pre && root.classList.contains('is-preloading')) {
    const line = pre.querySelector('[data-pre-line]');
    const km = pre.querySelector('[data-pre-km]');
    const len = line.getTotalLength();
    line.style.strokeDasharray = `${len}`;
    const p = { v: 0 };
    const draw = () => {
      line.style.strokeDashoffset = `${len * (1 - p.v)}`;
      km.textContent = String(Math.round(p.v * 100)).padStart(3, '0');
    };
    gsap.to(pre.querySelector('[data-pre-badge]'), { rotation: 360, duration: 10, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
    gsap.from(pre.querySelectorAll('.pre-mark, .pre-hand, .pre-road, .pre-km'), { y: 16, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07 });
    const crawl = gsap.to(p, { v: 0.85, duration: 2.2, ease: 'power2.out', onUpdate: draw });
    const start = performance.now();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const wait = Math.max(0, 900 - (performance.now() - start)) / 1000;
      crawl.kill();
      gsap.to(p, { v: 1, duration: 0.45, delay: wait, ease: 'power2.inOut', onUpdate: draw, onComplete: () => openIris(pre) });
    };
    if (document.readyState === 'complete') finish();
    else addEventListener('load', finish, { once: true });
    setTimeout(finish, 2400);
  }

  // Arriving through an internal link: keep the iris shut until the page's first picture and the
  // fonts are ready (at most 1.5 s), so the page is already drawn when it opens.
  if (iris && root.classList.contains('iris-closed')) whenPainted(1500).then(() => openIris(iris));

  // Leaving through an internal link: close the iris at the click, then navigate.
  if (!iris) return;
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduced()) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.closest('[data-menu]:not(.is-open)')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // same page (hash links)
    if (/\.(jpe?g|png|webp|mp4|pdf|xml)$/i.test(url.pathname)) return;
    e.preventDefault();
    try {
      sessionStorage.setItem('shen-iris', '1');
    } catch {}
    closeIris(iris, (e.clientX / innerWidth) * 100 || 50, (e.clientY / innerHeight) * 100 || 50, () => {
      location.href = url.href;
    });
  });

  // Back / forward from the page cache: make sure no curtain is left closed.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    root.classList.remove('iris-closed', 'iris-closing', 'is-preloading');
    iris.removeAttribute('style');
  });
}
