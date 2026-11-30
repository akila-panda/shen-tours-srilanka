// Frame-sequence scrubber: draws numbered WebP frames to a <canvas> from a 0–1 progress value.
// Shared by the road hero (R3), the Sigiriya climb (R4) and the hills (R5).
//
//   const seq = createFrameSequence(canvas, { base: '/media/road/d/', count: 120 });
//   seq.seek(0.4);        // from a ScrollTrigger onUpdate
//   createFrameSequence(canvas, { base, count, lazy: sectionEl }) // start loading only when near the viewport
//   seq.destroy();        // from the gsap.matchMedia cleanup
//
// Loading is coarse-to-fine: every 16th frame first, then every 8th, 4th, 2nd and the rest, so the
// scrub works (a little steppy) within a few hundred KB and sharpens as the rest arrives. Until a
// frame for the requested position exists, the nearest loaded one is drawn. The <img> poster in
// the HTML stays underneath, so nothing is ever blank.

const PASSES = [16, 8, 4, 2, 1];
const PARALLEL = 6;

export function createFrameSequence(canvas, { base, count, ext = 'webp', onFirstFrame, lazy = null, hd = null } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingQuality = 'high';
  const frames = new Array(count);
  const url = (i) => `${base}${String(i + 1).padStart(4, '0')}.${ext}`;

  let wanted = 0;
  let drawn = -1;
  let raf = 0;
  let dead = false;
  let first = true;

  // Coarse-to-fine queue, each index once.
  const queue = [];
  const seen = new Set();
  for (const step of PASSES) {
    for (let i = 0; i < count; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        queue.push(i);
      }
    }
  }
  if (!seen.has(count - 1)) queue.splice(1, 0, count - 1);

  const loadOne = async (i) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url(i);
    try {
      await img.decode();
    } catch {
      return;
    }
    if (dead) return;
    frames[i] = img;
    if (first) {
      first = false;
      canvas.classList.add('is-ready');
      onFirstFrame?.();
    }
    // A newly loaded frame may be closer to the wanted one than what's on screen.
    if (Math.abs(i - wanted) < Math.abs(drawn - wanted)) schedule();
  };

  const worker = async () => {
    while (!dead && queue.length) await loadOne(queue.shift());
  };
  // `lazy: element` waits until that element is within 1.5 screens of the viewport, so sections
  // far down the page don't compete with the hero for bandwidth on first load.
  let io = null;
  const begin = () => {
    io?.disconnect();
    io = null;
    for (let w = 0; w < PARALLEL; w++) worker();
  };
  if (lazy && 'IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && begin(), { rootMargin: '150% 0px' });
    io.observe(lazy);
  } else {
    begin();
  }

  // Sharp settle frames (`hd: { base, step }`): the scrub set is small and soft so it streams fast;
  // when the scroll rests for a moment on a large screen, the full-width frame for that spot is
  // fetched and drawn over it. Only frames you actually stop on are downloaded.
  const sharp = new Map();
  let settle = 0;
  let sharpOn = -1;
  const wantHd = () => hd && canvas.width > 1300 && canLoadFrames();
  const hdIndex = (i) => Math.floor(i / hd.step);
  const loadHd = (k) => {
    if (sharp.has(k)) return sharp.get(k);
    const img = new Image();
    img.decoding = 'async';
    img.src = `${hd.base}${String(k + 1).padStart(4, '0')}.${ext}`;
    const p = img.decode().then(() => img, () => null);
    sharp.set(k, p);
    if (sharp.size > 16) sharp.delete(sharp.keys().next().value);
    return p;
  };
  const queueSettle = () => {
    clearTimeout(settle);
    if (!wantHd()) return;
    settle = setTimeout(async () => {
      const k = hdIndex(wanted);
      const img = await loadHd(k);
      if (!img || dead || hdIndex(wanted) !== k) return;
      sharpOn = k;
      paint(img);
    }, 160);
  };

  const nearest = (i) => {
    if (frames[i]) return i;
    for (let d = 1; d < count; d++) {
      if (frames[i - d]) return i - d;
      if (frames[i + d]) return i + d;
    }
    return -1;
  };

  // Cover-fit, like object-fit: cover, with an optional focus point (0–1).
  let focusX = 0.5;
  let focusY = 0.5;
  const paint = (img) => {
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (cw - w) * focusX, (ch - h) * focusY, w, h);
  };
  const draw = () => {
    raf = 0;
    const i = nearest(wanted);
    if (i < 0) return;
    // Keep a sharp frame on screen while the wanted spot hasn't moved off it.
    if (sharpOn >= 0 && hd && hdIndex(wanted) === sharpOn && i === drawn) return;
    sharpOn = -1;
    paint(frames[i]);
    drawn = i;
    queueSettle();
  };
  const schedule = () => {
    if (!raf && !dead) raf = requestAnimationFrame(draw);
  };

  // Backing store follows the CSS box; DPR capped at 2 (frames are 1280 wide anyway).
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.imageSmoothingQuality = 'high';
    drawn = -1;
    sharpOn = -1;
    schedule();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  return {
    seek(progress) {
      const i = Math.round(Math.min(1, Math.max(0, progress)) * (count - 1));
      if (i === wanted && i === drawn) return;
      wanted = i;
      schedule();
    },
    focus(x, y) {
      focusX = x;
      focusY = y;
      drawn = -1;
      sharpOn = -1;
      schedule();
    },
    destroy() {
      dead = true;
      clearTimeout(settle);
      io?.disconnect();
      queue.length = 0;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.classList.remove('is-ready');
    },
  };
}

// Frames are a progressive enhancement: skip them for data savers and very slow connections.
export function canLoadFrames() {
  const c = navigator.connection;
  if (!c) return true;
  return !c.saveData && !/(^|-)2g$/.test(c.effectiveType || '');
}
