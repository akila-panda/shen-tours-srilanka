import { gsap, MQ } from '../motion.js';
import { createFrameSequence, canLoadFrames } from '../lib/frames.js';

// Moment 2: Sigiriya, the way up. One pinned stage in six chapters joined by laterite page-wipes:
// 1 approach · 2 the whole rock (look around) · 3 the path up, stop by stop · 4 the rock face ·
// 5 over the edge · 6 on top at sunset (look around). The three reasons are the notes on 1, 4, 5.
//
// Footage is one frame sequence (tools/make_frames.py sig): each chapter with film owns a block of
// frames, chapters without film hold the last frame. Without frames (Save-Data, 2G, files not made
// yet) the photo underneath stays and the chapters still play over it.
// Fallbacks: reduced motion or no JS → the static section (photo, notes, stops in normal flow).

// `film` = frames in that chapter's block of the sequence (0 = holds the previous frame).
// `len` = relative scroll length of the chapter.
// WordPress serves the frames from the media pack folder (window.SHEN_MEDIA); the static site from /media.
const MEDIA = window.SHEN_MEDIA || '/media';
const SETS = {
  desktop: {
    base: `${MEDIA}/sig/d/`,
    hd: { base: `${MEDIA}/sig/hd/`, step: 2 },
    pin: '+=560%',
    chapters: [
      { film: 30, len: 1 },
      { film: 30, len: 1.2 },
      { film: 0, len: 1.7 },
      { film: 30, len: 1 },
      { film: 30, len: 1 },
      { film: 30, len: 1.4 },
    ],
  },
  mobile: {
    base: `${MEDIA}/sig/m/`,
    pin: '+=380%',
    chapters: [
      { film: 24, len: 0.9 },
      { film: 24, len: 1 },
      { film: 0, len: 1.4 },
      { film: 0, len: 0.8 },
      { film: 0, len: 0.8 },
      { film: 24, len: 1 },
    ],
  },
};

const WIPE = 0.16; // timeline units for each half of a page-wipe

export function init(section) {
  const stage = section.querySelector('[data-climb-stage]');
  const canvas = section.querySelector('[data-climb-canvas]');
  const pan = section.querySelector('[data-climb-pan]');
  const wipe = section.querySelector('[data-climb-wipe]');
  const head = section.querySelector('.climb-head');
  const chapters = [...section.querySelectorAll('[data-chapter]')];
  const stops = [...section.querySelectorAll('[data-stop]')];
  const stopsList = section.querySelector('[data-climb-stops]');
  const count = section.querySelector('[data-climb-count]');
  const rail = section.querySelector('[data-climb-rail]');

  const mm = gsap.matchMedia();
  mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, ({ conditions }) => {
    const set = conditions.desktop ? SETS.desktop : SETS.mobile;
    stage.classList.add('is-climb');

    const total = set.chapters.reduce((n, c) => n + c.film, 0);
    const seq = canLoadFrames() ? createFrameSequence(canvas, { base: set.base, count: total, lazy: stage, hd: set.hd }) : null;
    const film = { p: 0 };

    gsap.set(chapters, { autoAlpha: 0 });
    // Stop cards are dealt in one by one (chapter 3).
    gsap.set(stops, { opacity: 0, y: 60, rotation: (i) => [-4, 3, -2, 4, -3][i % 5] });
    gsap.set(wipe, { clipPath: 'inset(100% 0 0 0)' });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: stage, start: 'top top', end: set.pin, pin: true, scrub: 0.6, anticipatePin: 1 },
      onUpdate: () => {
        seq?.seek(film.p);
        // Chapter counter and rail follow the scroll.
        const p = tl.progress();
        if (rail) rail.style.transform = `scaleX(${p})`;
        if (count) {
          const at = p * tl.duration();
          let i = 0;
          for (let k = 0; k < starts.length; k++) if (at >= starts[k]) i = k;
          const label = String(i + 1).padStart(2, '0');
          if (count.textContent !== label) count.textContent = label;
        }
      },
    });
    const starts = [];

    // Chapter start times and the first frame of each chapter's block.
    let t = 0;
    let frame = 0;
    const last = set.chapters.length - 1;
    const looks = [];
    set.chapters.forEach((c, i) => {
      const el = chapters[i];
      const end = t + c.len;
      starts.push(t);
      if (c.film && seq) {
        const from = frame / Math.max(1, total - 1);
        const to = (frame + c.film - 1) / Math.max(1, total - 1);
        tl.fromTo(film, { p: from }, { p: to, duration: c.len, immediateRender: false }, t);
      }
      frame += c.film;

      // Overlay: in just after the previous wipe, out just before the next one.
      const inAt = i === 0 ? 0 : t + WIPE;
      const outAt = i === last ? end : end - WIPE - 0.12;
      if (i === 0) gsap.set(el, { autoAlpha: 1 });
      else tl.to(el, { autoAlpha: 1, duration: 0.14 }, inAt);
      if (i !== last) tl.to(el, { autoAlpha: 0, duration: 0.12 }, outAt);

      // Page-wipe over the boundary: laterite rises, then leaves upward.
      if (i !== last) {
        tl.to(wipe, { clipPath: 'inset(0% 0 0 0)', duration: WIPE, ease: 'power2.in' }, end - WIPE);
        tl.to(wipe, { clipPath: 'inset(0 0 100% 0)', duration: WIPE, ease: 'power2.out' }, end);
        tl.set(wipe, { clipPath: 'inset(100% 0 0 0)' }, end + WIPE);
      }
      if (i === 1 || i === last) looks.push([t, end]);
      t = end;
    });

    // Chapter 3: the pen line runs down the stops and each one lights up in turn.
    const ch3 = set.chapters.reduce((acc, c, i) => (i < 2 ? acc + c.len : acc), 0);
    const ch3Len = set.chapters[2].len;
    tl.fromTo(stopsList, { '--pen': 0 }, { '--pen': 1, duration: ch3Len * 0.7 }, ch3 + WIPE + 0.1);
    stops.forEach((s, i) => {
      tl.to(s, { opacity: 1, y: 0, rotation: [-2, 1.5, -1, 2, -1.5][i % 5], duration: 0.14, ease: 'power3.out' }, ch3 + WIPE + 0.05 + (ch3Len * 0.6 * i) / stops.length);
    });

    // Look around (chapters 2 and 6, desktop): the footage pans a little with the cursor.
    let onMove;
    if (conditions.desktop) {
      const amp = { v: 0 };
      looks.forEach(([from, to]) => {
        tl.to(amp, { v: 1, duration: 0.1 }, from + WIPE).to(amp, { v: 0, duration: 0.1 }, to - WIPE - 0.1);
      });
      gsap.set(pan, { scale: 1.06 });
      const px = gsap.quickTo(pan, 'x', { duration: 1.1, ease: 'power3.out' });
      const py = gsap.quickTo(pan, 'y', { duration: 1.1, ease: 'power3.out' });
      onMove = (e) => {
        const dx = e.clientX / innerWidth - 0.5;
        const dy = e.clientY / innerHeight - 0.5;
        px(-dx * innerWidth * 0.05 * amp.v);
        py(-dy * innerHeight * 0.03 * amp.v);
      };
      stage.addEventListener('pointermove', onMove);
    }

    return () => {
      seq?.destroy();
      stage.classList.remove('is-climb');
      if (onMove) stage.removeEventListener('pointermove', onMove);
      gsap.set([...chapters, ...stops, pan, wipe, stopsList, head], { clearProps: 'all' });
    };
  });
}
