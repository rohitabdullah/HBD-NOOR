/*
 * Star-Field ASCII Convergence Portrait (Stays 100% ASCII)
 * --------------------------------------------------------
 * 1. Starts on black; when start() runs, tiny ASCII characters begin scattered
 *    all across the screen like stars in space.
 * 2. Each character flies/converges smoothly from outer space into its exact
 *    portrait coordinate in the center of the screen.
 * 3. Stays purely in tiny high-detail ASCII form (no solid photo crossfade,
 *    no eye movement or blinking), with ambient space stars twinkling gently.
 */
(() => {
  "use strict";

  const RAMP = "  .:-~=+*?!7%8@0";
  const SCRAMBLE = ".*+✦✧·:=#%@0";
  const FONT = "'JetBrains Mono', 'Courier New', ui-monospace, Menlo, monospace";
  const CHAR_ASPECT = 0.6;
  const FLY_SECONDS = 4.6;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.getElementById("reveal-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let image = null;
  let cells = [];
  let cols = 0, rows = 0, cellW = 0, cellH = 0, offsetX = 0, offsetY = 0;
  let stageW = 0, stageH = 0;
  let startTime = 0;
  let active = false;
  let rafId = null;
  let onCompleteCb = null;
  let completedFired = false;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -9 * clamp(x, 0, 1)));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (a, b, c = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };

  function build() {
    stageW = window.innerWidth;
    stageH = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = stageW * dpr;
    canvas.height = stageH * dpr;
    canvas.style.width = stageW + "px";
    canvas.style.height = stageH + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!image) return;

    const imgAspect = image.width / image.height;
    const maxW = stageW * (stageW < 600 ? 0.86 : 0.56);
    const maxH = stageH * (stageW < 600 ? 0.54 : 0.62);
    const portraitH = Math.min(maxH, maxW / imgAspect);
    const charSize = stageW < 520 ? 3.2 : 3.9;
    rows = clamp(Math.round(portraitH / charSize), 95, 195);
    cols = Math.round((rows * imgAspect) / CHAR_ASPECT);
    cellH = portraitH / rows;
    cellW = cellH * CHAR_ASPECT;
    offsetX = (stageW - cols * cellW) / 2;
    offsetY = clamp((stageH * 0.68 - portraitH) * 0.5, 58, stageH * 0.2);

    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.imageSmoothingQuality = "high";
    octx.drawImage(image, 0, 0, cols, rows);
    const px = octx.getImageData(0, 0, cols, rows).data;

    const lumAt = (c, r) => {
      const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
      return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
    };
    const localMean = (c, r) => {
      let sum = 0, n = 0;
      for (let y = r - 2; y <= r + 2; y++) {
        for (let x = c - 3; x <= c + 3; x++) {
          sum += lumAt(x, y);
          n++;
        }
      }
      return sum / n;
    };

    const isBackdrop = (c, r) => {
      const j = (r * cols + c) * 4;
      if (px[j + 3] < 180) return true;
      const sat = Math.max(px[j], px[j + 1], px[j + 2]) - Math.min(px[j], px[j + 1], px[j + 2]);
      return lumAt(c, r) > 0.88 && sat < 22;
    };
    const bgMask = new Uint8Array(cols * rows);
    const stack = [];
    for (let c = 0; c < cols; c++) stack.push(c, 0, c, rows - 1);
    for (let r = 0; r < rows; r++) stack.push(0, r, cols - 1, r);
    while (stack.length) {
      const r = stack.pop(), c = stack.pop();
      if (c < 0 || r < 0 || c >= cols || r >= rows || bgMask[r * cols + c] || !isBackdrop(c, r)) continue;
      bgMask[r * cols + c] = 1;
      stack.push(c + 1, r, c - 1, r, c, r + 1, c, r - 1);
    }

    const cx = cols * 0.56;
    const cy = rows * 0.42;
    cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4;
        if (bgMask[r * cols + c]) continue;

        // Soft organic portrait silhouette vignette so outer wall/border fades cleanly into space
        const nx = c / cols;
        const ny = r / rows;
        const dHead = Math.hypot((nx - 0.56) / 0.34, (ny - 0.40) / 0.35);
        const dBody = Math.hypot((nx - 0.50) / 0.48, (ny - 0.82) / 0.28);
        const dPortrait = Math.min(dHead, dBody);
        const vignette = clamp(1 - smooth(0.80, 1.12, dPortrait), 0, 1);
        const bottomFade = clamp(1 - smooth(0.88, 1.0, ny), 0, 1);
        const cellAlpha = (px[i + 3] / 255) * vignette * bottomFade;
        if (cellAlpha < 0.08) continue;

        const R = px[i], G = px[i + 1], B = px[i + 2];
        const base = lumAt(c, r);
        const detail = base - localMean(c, r);
        const lum = clamp(base + detail * 1.52, 0, 1);

        const tx = offsetX + c * cellW;
        const ty = offsetY + r * cellH;

        // Scatter starting point across all directions in outer space
        const angle = hash(c, r, 1) * Math.PI * 2;
        const spread = (0.35 + hash(c, r, 2) * 0.95) * Math.max(stageW, stageH) * 0.72;
        const sx = stageW * 0.5 + Math.cos(angle) * spread;
        const sy = stageH * 0.5 + Math.sin(angle) * spread;

        // Subtle curved drift arc on flight
        const swirl = (hash(c, r, 3) - 0.5) * 140;
        const dist = Math.hypot((c - cx) / (cols * 0.45), (r - cy) / (rows * 0.5));
        const delay = hash(c, r, 5) * 1.15 + clamp(dist, 0, 1) * 0.55;
        const dur = 2.4 + hash(c, r, 9) * 1.25;

        cells.push({
          c, r, R, G, B, lum,
          tx, ty, sx, sy, swirl,
          alpha: cellAlpha,
          delay,
          dur,
          seed: hash(r, c, 7),
        });
      }
    }

    const sorted = cells.map((k) => k.lum).sort((a, b) => a - b);
    const lo = sorted[Math.floor(sorted.length * 0.03)] || 0;
    const hi = sorted[Math.floor(sorted.length * 0.97)] || 1;
    for (const k of cells) {
      const l = clamp((k.lum - lo) / (hi - lo || 1), 0, 1);
      const n = clamp((l - 0.04) / 0.92, 0, 1);
      const ink = 0.24 + 0.76 * Math.pow(n, 0.85);
      k.ch = RAMP[clamp(Math.round(ink * (RAMP.length - 1)), 0, RAMP.length - 1)];

      const grey = (k.R + k.G + k.B) / 3, sat = 1.34;
      let r = grey + (k.R - grey) * sat;
      let g = grey + (k.G - grey) * sat;
      let b = grey + (k.B - grey) * sat;
      const m = Math.max(r, g, b, 1);
      const value = 128 + ink * 127;
      r = clamp((r / m) * value, 0, 255) | 0;
      g = clamp((g / m) * value, 0, 255) | 0;
      b = clamp((b / m) * value, 0, 255) | 0;
      k.color = `rgb(${r},${g},${b})`;
    }
  }

  function frame(now) {
    if (!active) { rafId = null; return; }
    rafId = requestAnimationFrame(frame);

    const t = reduceMotion ? FLY_SECONDS + 1 : (now - startTime) / 1000;
    const bgGlow = smooth(0, 1.8, t);

    // Keep transparent so universal #space-canvas shines behind the converging ASCII stars
    ctx.clearRect(0, 0, stageW, stageH);

    if (!image || !cells.length) return;

    ctx.font = `bold ${cellH * 1.15}px ${FONT}`;
    ctx.textBaseline = "top";
    let lastStyle = "";

    for (const cell of cells) {
      const raw = (t - cell.delay) / cell.dur;
      const p = easeOutExpo(raw);

      // Before a character starts flying in, show it softly drifting like a distant star
      if (raw <= 0) {
        const starTwinkle = (0.25 + 0.45 * Math.sin(t * 2 + cell.seed * 20)) * bgGlow;
        if (starTwinkle > 0.05) {
          ctx.fillStyle = `rgba(255,235,245,${starTwinkle.toFixed(2)})`;
          lastStyle = "";
          ctx.fillText("·", cell.sx, cell.sy);
        }
        continue;
      }

      // Converge from outer space (sx, sy) along a soft curved arc into (tx, ty)
      const arc = Math.sin(p * Math.PI) * cell.swirl * (1 - p);
      const x = cell.sx + (cell.tx - cell.sx) * p + arc;
      const y = cell.sy + (cell.ty - cell.sy) * p - arc * 0.4;

      const settled = raw >= 1;
      const ch = settled
        ? cell.ch
        : p < 0.72
          ? SCRAMBLE[Math.floor(t * 18 + cell.seed * 100) % SCRAMBLE.length]
          : cell.ch;
      if (ch === " ") continue;

      const shimmer = settled && hash(cell.c, cell.r, Math.floor(t * 3)) > 0.996 ? 1 : 0;
      const a = (0.45 + 0.55 * p) * cell.alpha;
      const col = shimmer ? "#fff5fb" : cell.color;
      const style = col + "|" + a.toFixed(2);
      if (style !== lastStyle) {
        ctx.fillStyle = col;
        ctx.globalAlpha = a;
        lastStyle = style;
      }
      ctx.fillText(ch, x, y);
    }
    ctx.globalAlpha = 1;

    if (t >= FLY_SECONDS + 0.6 && !completedFired) {
      completedFired = true;
      if (typeof onCompleteCb === "function") {
        onCompleteCb();
      }
    }
  }

  function load(src) {
    const img = new Image();
    img.onload = () => {
      image = img;
      build();
    };
    img.src = src;
  }

  window.addEventListener("resize", () => {
    if (active) build();
  });

  window.AsciiReveal = {
    start(onComplete) {
      onCompleteCb = onComplete;
      completedFired = false;
      active = true;
      startTime = performance.now();
      build();
      if (!rafId) rafId = requestAnimationFrame(frame);
    },
    stop() {
      active = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    },
  };

  if (window.PORTRAIT_SRC) load(window.PORTRAIT_SRC);
})();
