import { gsap, MQ } from '../motion.js';
import { createFrameSequence, canLoadFrames } from '../lib/frames.js';

// Moment 3: into the cool hills. One pinned stage, three chapters: mist (the cursor wipes it away
// and it slowly drifts back; on phones it parts as you scroll), tea hills rising into cloud, and a
// walk towards the waterfall with the colour grade cooling and the Hill Country ticket sliding in.
// One frame sequence (tools/make_frames.py hills); a soft veil covers each jump between clips.
// Fallbacks: reduced motion / no JS → static section (photo, captions, ticket); no frames → photo stays.

const SETS = {
  desktop: { base: '/media/hills/d/', pin: '+=420%', chapters: [{ film: 30, len: 1.3 }, { film: 24, len: 0.9 }, { film: 40, len: 1.7 }] },
  mobile: { base: '/media/hills/m/', pin: '+=300%', chapters: [{ film: 20, len: 1.1 }, { film: 18, len: 0.8 }, { film: 24, len: 1.3 }] },
};
const VEIL = 0.14;

export function init(section) {
  const stage = section.querySelector('[data-cool-stage]');
  const canvas = section.querySelector('[data-cool-canvas]');
  const fog = section.querySelector('[data-cool-fog]');
  const veil = section.querySelector('[data-cool-veil]');
  const chapters = [...section.querySelectorAll('[data-cool-chapter]')];
  const ticket = section.querySelector('[data-cool-ticket]');

  const mm = gsap.matchMedia();
  mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, ({ conditions }) => {
    const set = conditions.desktop ? SETS.desktop : SETS.mobile;
    stage.classList.add('is-cool');

    const total = set.chapters.reduce((n, c) => n + c.film, 0);
    const seq = canLoadFrames() ? createFrameSequence(canvas, { base: set.base, count: total, lazy: stage }) : null;
    const film = { p: 0 };
    const grade = { g: 0 };
    const applyGrade = () => {
      canvas.style.filter = grade.g ? `saturate(${1 - 0.18 * grade.g}) hue-rotate(${-12 * grade.g}deg) brightness(${1 - 0.06 * grade.g})` : '';
    };

    // Fog: painted once, erased under the cursor (desktop), healing a little every frame.
    const fctx = fog.getContext('2d');
    const base = document.createElement('canvas');
    let raf = 0;
    let dirty = false;
    const paintFog = () => {
      const w = (fog.width = base.width = Math.max(2, Math.round(stage.clientWidth / 2)));
      const h = (fog.height = base.height = Math.max(2, Math.round(stage.clientHeight / 2)));
      const b = base.getContext('2d');
      b.fillStyle = 'rgb(232 238 236)';
      b.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const g = b.createRadialGradient(((i * 0.37) % 1) * w, ((i * 0.61) % 1) * h, 0, ((i * 0.37) % 1) * w, ((i * 0.61) % 1) * h, w * 0.3);
        g.addColorStop(0, 'rgb(255 255 255 / 0.55)');
        g.addColorStop(1, 'rgb(255 255 255 / 0)');
        b.fillStyle = g;
        b.fillRect(0, 0, w, h);
      }
      fctx.globalCompositeOperation = 'source-over';
      fctx.globalAlpha = 1;
      fctx.drawImage(base, 0, 0);
    };
    paintFog();
    const heal = () => {
      raf = 0;
      if (!dirty) return;
      fctx.globalCompositeOperation = 'source-over';
      fctx.globalAlpha = 0.02;
      fctx.drawImage(base, 0, 0);
      fctx.globalAlpha = 1;
      raf = requestAnimationFrame(heal);
    };
    const erase = (e) => {
      const r = fog.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * fog.width;
      const y = ((e.clientY - r.top) / r.height) * fog.height;
      const rad = fog.width * 0.12;
      const g = fctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgb(0 0 0 / 0.9)');
      g.addColorStop(1, 'rgb(0 0 0 / 0)');
      fctx.globalCompositeOperation = 'destination-out';
      fctx.fillStyle = g;
      fctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      dirty = true;
      if (!raf) raf = requestAnimationFrame(heal);
    };
    if (conditions.desktop) stage.addEventListener('pointermove', erase);

    gsap.set(chapters, { autoAlpha: 0 });
    gsap.set(veil, { autoAlpha: 0 });
    gsap.set(fog, { autoAlpha: 1 });
    if (ticket) gsap.set(ticket, { autoAlpha: 0, y: 40 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: stage, start: 'top top', end: set.pin, pin: true, scrub: 0.6, anticipatePin: 1, onRefresh: paintFog },
      onUpdate: () => seq?.seek(film.p),
    });

    let t = 0;
    let frame = 0;
    const last = set.chapters.length - 1;
    set.chapters.forEach((c, i) => {
      const el = chapters[i];
      const end = t + c.len;
      if (seq) {
        const from = frame / Math.max(1, total - 1);
        const to = (frame + c.film - 1) / Math.max(1, total - 1);
        tl.fromTo(film, { p: from }, { p: to, duration: c.len, immediateRender: false }, t);
      }
      frame += c.film;
      if (i === 0) gsap.set(el, { autoAlpha: 1 });
      else tl.to(el, { autoAlpha: 1, duration: 0.14 }, t + VEIL);
      if (i !== last) {
        tl.to(el, { autoAlpha: 0, duration: 0.12 }, end - VEIL - 0.12);
        // The veil thickens over the jump between clips, then clears.
        tl.to(veil, { autoAlpha: 1, duration: VEIL }, end - VEIL).to(veil, { autoAlpha: 0, duration: VEIL }, end);
      }
      t = end;
    });

    // Mist: fades out over the end of chapter 1; on phones it parts from the start instead.
    const c1 = set.chapters[0].len;
    if (conditions.desktop) tl.to(fog, { autoAlpha: 0, duration: 0.3 }, c1 - 0.45);
    else tl.to(fog, { autoAlpha: 0, duration: c1 * 0.8 }, 0);

    // Chapter 3: the grade cools and the ticket arrives at the end.
    const c3 = set.chapters[0].len + set.chapters[1].len;
    tl.to(grade, { g: 1, duration: set.chapters[2].len, onUpdate: applyGrade }, c3);
    if (ticket) tl.to(ticket, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power3.out' }, t - 0.4);

    return () => {
      seq?.destroy();
      cancelAnimationFrame(raf);
      stage.removeEventListener('pointermove', erase);
      canvas.style.filter = '';
      stage.classList.remove('is-cool');
      gsap.set([...chapters, fog, veil, ...(ticket ? [ticket] : [])], { clearProps: 'all' });
    };
  });
}
