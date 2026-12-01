import { gsap, ScrollTrigger, MQ } from '../motion.js';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin, SplitText);

// The Living Map (homepage hero). Intro: the coast draws, the photo pins pop, the route draws and
// the van sets off from the airport and keeps driving the loop. Chips switch the route (the van
// follows the new road) or show the airport lines with drive times. Pins light up as the van
// passes. Reduced motion: everything is shown at once and nothing moves.
export function init(root) {
  const map = root.querySelector('[data-hm-map]');
  const van = root.querySelector('[data-hm-van]');
  const coast = root.querySelector('[data-hm-coast]');
  const paths = Object.fromEntries([...root.querySelectorAll('[data-hm-path]')].map((p) => [p.dataset.hmPath, p]));
  const pins = [...root.querySelectorAll('[data-hm-pin]')];
  const strip = [...root.querySelectorAll('[data-hm-strip]')];
  const chips = [...root.querySelectorAll('[data-hm-route]')];
  const cards = [...root.querySelectorAll('[data-hm-cardfor]')];
  const alines = [...root.querySelectorAll('[data-hm-aline]')];
  const reduced = matchMedia(MQ.reduced).matches;
  let current = 'loop';
  let drive = null;

  initClock(root);
  initQuotes(root);

  // Pin positions in SVG units, for "the van is passing" checks.
  const pinXY = pins.map((p) => {
    const l = parseFloat(p.style.getPropertyValue('--l'));
    const t = parseFloat(p.style.getPropertyValue('--t'));
    return { el: p, key: p.dataset.hmPin, x: (l / 100) * 360, y: (t / 100) * 600 };
  });

  const setStops = (key) => {
    const stops = key === 'airport' ? null : (paths[key]?.dataset.stops ?? '').split(' ');
    pinXY.forEach((p) => p.el.classList.toggle('is-dim', !!stops && !stops.includes(p.key)));
  };
  const setCard = (key) => cards.forEach((c) => (c.hidden = c.dataset.hmCardfor !== key));

  const startVan = (key) => {
    drive?.kill();
    const path = paths[key];
    if (!path || reduced) return;
    van.classList.add('is-on');
    const len = path.getTotalLength();
    drive = gsap.to(van, {
      motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true },
      duration: Math.max(10, len / 26),
      ease: 'none',
      repeat: -1,
      onUpdate() {
        const pt = path.getPointAtLength(this.progress() * len);
        pinXY.forEach((p) => p.el.classList.toggle('is-pass', Math.hypot(p.x - pt.x, p.y - pt.y) < 12));
      },
    });
  };

  const show = (key, animate = true) => {
    current = key;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.hmRoute === key)));
    setCard(key);
    setStops(key);
    map.classList.toggle('is-airport', key === 'airport');
    Object.entries(paths).forEach(([k, p]) => p.classList.toggle('is-on', k === key));
    if (key === 'airport') {
      drive?.kill();
      pins.forEach((p) => p.classList.remove('is-pass'));
      if (animate && !reduced) gsap.fromTo(alines, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.1, ease: 'power2.inOut', stagger: 0.07 });
      return;
    }
    if (animate && !reduced) gsap.fromTo(paths[key], { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.4, ease: 'power2.inOut' });
    startVan(key);
  };

  chips.forEach((c) => c.addEventListener('click', () => show(c.dataset.hmRoute)));
  strip.forEach((a) => {
    const on = (v) => {
      a.classList.toggle('is-on', v);
      pins.find((p) => p.dataset.hmPin === a.dataset.hmStrip)?.classList.toggle('is-pass', v);
    };
    a.addEventListener('pointerenter', () => on(true));
    a.addEventListener('pointerleave', () => on(false));
    a.addEventListener('focus', () => on(true));
    a.addEventListener('blur', () => on(false));
  });

  if (reduced) {
    show('loop', false);
    return;
  }

  // Intro
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    const title = root.querySelector('[data-hm-title]');
    const split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 });
    tl.from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.08 }, 0)
      .fromTo(root.querySelectorAll('[data-hm-reveal]'), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.07, clearProps: 'transform,opacity,visibility' }, 0.2)
      .fromTo(coast, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.8, ease: 'power2.inOut' }, 0.1)
      .fromTo(root.querySelector('[data-hm-land]'), { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out' }, 0.6)
      .fromTo(pins.map((p) => p.querySelector('.hm-pin-link')), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.7, stagger: 0.06, ease: 'back.out(1.6)', clearProps: 'transform,opacity,visibility' }, 1.1)
      .fromTo(root.querySelectorAll('.hm-chips, .hm-card, .hm-cmb-label'), { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity,visibility' }, 1.3)
      .add(() => show('loop'), 1.5);

    // Map follows the pointer a few pixels (2D only, stays sharp).
    const par = root.querySelector('[data-hm-parallax]');
    let onMove;
    if (matchMedia('(hover: hover)').matches) {
      const qx = gsap.quickTo(par, 'x', { duration: 1.2, ease: 'power3.out' });
      const qy = gsap.quickTo(par, 'y', { duration: 1.2, ease: 'power3.out' });
      onMove = (e) => {
        qx((e.clientX / innerWidth - 0.5) * -14);
        qy((e.clientY / innerHeight - 0.5) * -10);
      };
      root.addEventListener('pointermove', onMove);
    }
    // Pause the van when the hero is off screen.
    const st = ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? drive?.play() : drive?.pause()) });
    return () => {
      split.revert();
      st.kill();
      if (onMove) root.removeEventListener('pointermove', onMove);
    };
  });
}

function initClock(root) {
  const el = root.querySelector('[data-hm-clock]');
  const out = root.querySelector('[data-hm-clock-text]');
  if (!el || !out) return;
  const lang = (document.documentElement.lang || 'en').slice(0, 2);
  const fmt = new Intl.DateTimeFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: lang !== 'pl', timeZone: 'Asia/Colombo' });
  const tick = () => (out.textContent = el.dataset.tpl.replace('{time}', fmt.format(new Date())));
  tick();
  setInterval(tick, 30000);
}

// Guest quotes take turns every 6 s (paused on hover / focus, never with reduced motion);
// the dots jump to a quote.
function initQuotes(root) {
  const box = root.querySelector('[data-hm-quotes]');
  if (!box) return;
  const items = [...box.querySelectorAll('[data-hm-quote]')];
  const dots = [...box.querySelectorAll('[data-hm-dot]')];
  if (items.length < 2) return;
  let i = 0;
  let timer = 0;
  const go = (k) => {
    const prev = items[i];
    i = (k + items.length) % items.length;
    const next = items[i];
    dots.forEach((d, n) => d.setAttribute('aria-pressed', String(n === i)));
    if (prev === next) return;
    prev.classList.remove('is-on');
    prev.setAttribute('aria-hidden', 'true');
    next.classList.add('is-on');
    next.removeAttribute('aria-hidden');
    if (!matchMedia(MQ.reduced).matches) gsap.fromTo(next, { y: 10 }, { y: 0, duration: 0.6, ease: 'expo.out' });
  };
  const play = () => {
    clearInterval(timer);
    if (!matchMedia(MQ.reduced).matches) timer = setInterval(() => go(i + 1), 6000);
  };
  const stop = () => clearInterval(timer);
  dots.forEach((d, n) => d.addEventListener('click', () => { go(n); play(); }));
  box.addEventListener('pointerenter', stop);
  box.addEventListener('pointerleave', play);
  box.addEventListener('focusin', stop);
  box.addEventListener('focusout', play);
  play();
}
