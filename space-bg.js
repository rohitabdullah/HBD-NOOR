/*
 * Spaceship Viewport Cosmic Engine
 * --------------------------------
 * Renders the universal space backdrop seen from inside the spaceship cockpit:
 * - Earth view ("earth-orbit") -> zooms out as ship launches upward
 * - Lightspeed Hyperdrive ("hyperdrive") -> radial star streaks
 * - Fantasy Heavens ("heavens") -> luminous golden-violet-rose celestial expanse
 * - Planet-to-planet sectors ("rose-nebula", "aurora-deep", "golden-dawn", "moonlit-sky")
 *   each with distinct nebula atmosphere + a rendered planet/moon in view.
 */
(() => {
  "use strict";

  const canvas = document.getElementById("space-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SCENES = {
    "earth-orbit": {
      base: "#010207",
      driftX: -0.02,
      driftY: 0.01,
      brightness: 0.95,
      nebulae: [
        { x: 0.35, y: 0.35, rx: 0.5, ry: 0.25, rot: -0.4, color: "rgba(32, 62, 122, 0.16)" },
      ],
      planet: { kind: "earth", x: 0.5, y: 0.72, r: 0.28 },
    },
    heavens: {
      base: "#050210",
      driftX: -0.04,
      driftY: 0.02,
      brightness: 1.15,
      nebulae: [
        { x: 0.28, y: 0.32, rx: 0.62, ry: 0.34, rot: -0.38, color: "rgba(116, 62, 168, 0.28)" },
        { x: 0.72, y: 0.62, rx: 0.56, ry: 0.32, rot: -0.25, color: "rgba(196, 88, 146, 0.22)" },
        { x: 0.50, y: 0.44, rx: 0.45, ry: 0.38, rot: 0.15, color: "rgba(246, 192, 120, 0.18)" },
      ],
      planet: null,
    },
    "rose-nebula": {
      base: "#0b0414",
      driftX: -0.08,
      driftY: -0.04,
      brightness: 1.08,
      nebulae: [
        { x: 0.22, y: 0.28, rx: 0.58, ry: 0.38, rot: 0.35, color: "rgba(198, 74, 132, 0.28)" },
        { x: 0.76, y: 0.68, rx: 0.54, ry: 0.36, rot: -0.25, color: "rgba(134, 78, 186, 0.24)" },
        { x: 0.50, y: 0.46, rx: 0.45, ry: 0.30, rot: 0.1, color: "rgba(232, 132, 162, 0.16)" },
      ],
      planet: { kind: "ringed-rose", x: 0.18, y: 0.22, r: 0.11 },
    },
    "aurora-deep": {
      base: "#060315",
      driftX: 0.08,
      driftY: -0.06,
      brightness: 1.12,
      nebulae: [
        { x: 0.20, y: 0.65, rx: 0.62, ry: 0.32, rot: -0.28, color: "rgba(116, 40, 146, 0.28)" },
        { x: 0.78, y: 0.26, rx: 0.52, ry: 0.34, rot: 0.42, color: "rgba(48, 86, 172, 0.24)" },
        { x: 0.52, y: 0.50, rx: 0.42, ry: 0.24, rot: -0.12, color: "rgba(204, 62, 134, 0.14)" },
      ],
      planet: { kind: "aurora", x: 0.82, y: 0.22, r: 0.12 },
    },
    "golden-dawn": {
      base: "#0b0511",
      driftX: -0.06,
      driftY: 0.06,
      brightness: 1.1,
      nebulae: [
        { x: 0.50, y: 0.86, rx: 0.82, ry: 0.38, rot: 0.02, color: "rgba(222, 136, 92, 0.30)" },
        { x: 0.26, y: 0.34, rx: 0.48, ry: 0.30, rot: 0.3, color: "rgba(162, 74, 128, 0.20)" },
        { x: 0.75, y: 0.42, rx: 0.44, ry: 0.28, rot: -0.2, color: "rgba(118, 142, 198, 0.15)" },
      ],
      planet: { kind: "golden", x: 0.50, y: 1.06, r: 0.42 },
    },
    "moonlit-sky": {
      base: "#040a1a",
      driftX: 0.05,
      driftY: 0.03,
      brightness: 1.06,
      nebulae: [
        { x: 0.72, y: 0.24, rx: 0.54, ry: 0.36, rot: -0.32, color: "rgba(54, 118, 204, 0.28)" },
        { x: 0.25, y: 0.70, rx: 0.58, ry: 0.34, rot: 0.22, color: "rgba(38, 72, 152, 0.24)" },
        { x: 0.50, y: 0.45, rx: 0.42, ry: 0.30, rot: 0.05, color: "rgba(128, 178, 232, 0.14)" },
      ],
      planet: { kind: "moon", x: 0.16, y: 0.24, r: 0.10 },
    },
  };

  const STAR_PALETTE = [
    [206, 228, 255],
    [245, 246, 255],
    [255, 246, 224],
    [255, 220, 176],
    [246, 212, 232],
  ];

  let W = 0, H = 0;
  let currentScene = "earth-orbit";
  let prevNebulaCanvas = null;
  let nextNebulaCanvas = null;
  let transitionT = 1;
  let warpIntensity = 0;
  let warpTarget = 0;
  let earthScale = 1;
  let earthYOffset = 0;
  let earthFade = 1;
  let launchingEarth = false;
  let launchProgress = 0;
  let rafId = null;
  let lastNow = performance.now();
  let nextMeteorAt = performance.now() + 2600;

  const stars = [];
  const warpStars = [];
  const meteors = [];

  const hash = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  function buildStarfield() {
    stars.length = 0;
    const count = W < 600 ? 220 : 340;
    for (let i = 0; i < count; i++) {
      const layer = i < count * 0.65 ? 0 : i < count * 0.92 ? 1 : 2;
      const col = STAR_PALETTE[Math.floor(hash(i, 7) * STAR_PALETTE.length)];
      stars.push({
        x: hash(i, 1) * W,
        y: hash(i, 2) * H,
        layer,
        r: layer === 0 ? 0.45 + hash(i, 3) * 0.55 : layer === 1 ? 0.8 + hash(i, 3) * 0.7 : 1.35 + hash(i, 3) * 0.85,
        alpha: layer === 0 ? 0.35 + hash(i, 4) * 0.4 : layer === 1 ? 0.55 + hash(i, 4) * 0.4 : 0.82 + hash(i, 4) * 0.18,
        phase: hash(i, 5) * 6.283,
        speed: 0.7 + hash(i, 6) * 2.1,
        spike: layer === 2 && hash(i, 9) > 0.45,
        color: col,
      });
    }

    warpStars.length = 0;
    const wCount = W < 600 ? 110 : 170;
    for (let i = 0; i < wCount; i++) {
      warpStars.push({
        angle: hash(i, 12) * Math.PI * 2,
        dist: 0.04 + hash(i, 13) * 0.96,
        speed: 0.7 + hash(i, 14) * 1.6,
        color: STAR_PALETTE[i % STAR_PALETTE.length],
        thick: 0.9 + hash(i, 15) * 1.4,
      });
    }
  }

  function renderNebulaBuffer(sceneName) {
    const cfg = SCENES[sceneName] || SCENES.heavens;
    const off = document.createElement("canvas");
    off.width = Math.max(1, Math.round(W * 0.5));
    off.height = Math.max(1, Math.round(H * 0.5));
    const octx = off.getContext("2d");
    const ow = off.width, oh = off.height;

    octx.fillStyle = cfg.base;
    octx.fillRect(0, 0, ow, oh);

    octx.save();
    octx.translate(ow * 0.5, oh * 0.5);
    octx.rotate(-0.42);
    const mw = octx.createLinearGradient(0, -oh * 0.42, 0, oh * 0.42);
    mw.addColorStop(0, "rgba(255,255,255,0)");
    mw.addColorStop(0.5, "rgba(180, 190, 235, 0.05)");
    mw.addColorStop(1, "rgba(255,255,255,0)");
    octx.fillStyle = mw;
    octx.fillRect(-ow, -oh * 0.42, ow * 2, oh * 0.84);
    octx.restore();

    for (const neb of cfg.nebulae) {
      octx.save();
      octx.translate(ow * neb.x, oh * neb.y);
      octx.rotate(neb.rot);
      octx.scale(1, neb.ry / neb.rx);
      const rad = Math.max(ow, oh) * neb.rx;
      const g = octx.createRadialGradient(0, 0, 0, 0, 0, rad);
      g.addColorStop(0, neb.color);
      g.addColorStop(0.55, neb.color.replace(/[\d.]+\)$/, (m) => `${(parseFloat(m) * 0.4).toFixed(3)})`));
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      octx.fillStyle = g;
      octx.beginPath();
      octx.arc(0, 0, rad, 0, Math.PI * 2);
      octx.fill();
      octx.restore();
    }
    return off;
  }

  const planetCache = new Map();

  function hash3(x, y, z) {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function noise3(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const fx = x - ix, fy = y - iy, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const uz = fz * fz * (3 - 2 * fz);
    const lerp = (a, b, t) => a + (b - a) * t;
    const c000 = hash3(ix, iy, iz), c100 = hash3(ix + 1, iy, iz);
    const c010 = hash3(ix, iy + 1, iz), c110 = hash3(ix + 1, iy + 1, iz);
    const c001 = hash3(ix, iy, iz + 1), c101 = hash3(ix + 1, iy, iz + 1);
    const c011 = hash3(ix, iy + 1, iz + 1), c111 = hash3(ix + 1, iy + 1, iz + 1);
    return lerp(
      lerp(lerp(c000, c100, ux), lerp(c010, c110, ux), uy),
      lerp(lerp(c001, c101, ux), lerp(c011, c111, ux), uy),
      uz
    );
  }

  function fbm3(x, y, z, octaves = 4) {
    let v = 0, amp = 0.5, freq = 1;
    for (let o = 0; o < octaves; o++) {
      v += amp * noise3(x * freq, y * freq, z * freq);
      freq *= 2.05;
      amp *= 0.5;
    }
    return v;
  }

  function getPlanetTexture(kind, radPx) {
    const texR = Math.min(200, Math.max(72, Math.round(radPx / 8) * 8));
    const key = `${kind}:${texR}`;
    if (planetCache.has(key)) return planetCache.get(key);

    const size = texR * 2;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d");
    const imgData = octx.createImageData(size, size);
    const data = imgData.data;

    // Light source from upper-left-front
    const lx = -0.56, ly = -0.52, lz = 0.64;
    const lLen = Math.hypot(lx, ly, lz);
    const LX = lx / lLen, LY = ly / lLen, LZ = lz / lLen;
    const hx = LX, hy = LY, hz = LZ + 1;
    const hLen = Math.hypot(hx, hy, hz);
    const HX = hx / hLen, HY = hy / hLen, HZ = hz / hLen;

    for (let py = 0; py < size; py++) {
      const ny = (py + 0.5 - texR) / texR;
      for (let px = 0; px < size; px++) {
        const nx = (px + 0.5 - texR) / texR;
        const r2 = nx * nx + ny * ny;
        const idx = (py * size + px) * 4;
        if (r2 >= 1) continue;

        const nz = Math.sqrt(1 - r2);
        const rimAA = Math.min(1, (1 - Math.sqrt(r2)) * texR * 0.65);
        const ndotl = nx * LX + ny * LY + nz * LZ;
        const day = Math.max(0, ndotl);
        const wrapLight = Math.max(0, Math.min(1, (ndotl + 0.18) / 1.18));
        const fresnel = Math.pow(1 - nz, 2.6);
        const spec = Math.pow(Math.max(0, nx * HX + ny * HY + nz * HZ), 28);

        let cr = 0, cg = 0, cb = 0;

        if (kind === "earth") {
          const cont = fbm3(nx * 2.5 + 3.1, ny * 2.5 - 1.2, nz * 2.5 + 0.8, 5);
          const detail = fbm3(nx * 9.0, ny * 9.0, nz * 9.0, 3);
          const elev = cont + (detail - 0.5) * 0.22;
          const polar = Math.abs(ny) + (detail - 0.5) * 0.14 > 0.82;

          let sr, sg, sb, isOcean = false;
          if (polar) {
            sr = 228; sg = 238; sb = 248;
          } else if (elev > 0.525) {
            const arid = Math.max(0, Math.min(1, (elev - 0.525) * 5.2));
            const forest = fbm3(nx * 5.2 + 9, ny * 5.2, nz * 5.2, 3);
            sr = 52 + arid * 95 + forest * 28;
            sg = 112 + arid * 32 + forest * 34;
            sb = 58 + arid * 22;
          } else {
            isOcean = true;
            const shelf = Math.max(0, Math.min(1, (elev - 0.36) * 5.5));
            sr = 10 + shelf * 26;
            sg = 52 + shelf * 68;
            sb = 118 + shelf * 66;
          }

          // Wispy latitude-sheared atmospheric clouds
          const cWarp = fbm3(nx * 2.2, ny * 3.8 + 4, nz * 2.2, 3);
          const cloudNoise = fbm3(nx * 3.8 + cWarp * 1.1 + 7, ny * 6.5 - 2, nz * 3.8, 4);
          const cloud = Math.max(0, Math.min(1, (cloudNoise - 0.52) * 3.2));

          const lit = 0.04 + 0.96 * Math.pow(wrapLight, 0.85);
          const oceanSpec = isOcean ? spec * (1 - cloud) * 0.48 : 0;

          cr = sr * lit * (1 - cloud * 0.78) + 242 * cloud * lit + oceanSpec * 195 + fresnel * day * 55;
          cg = sg * lit * (1 - cloud * 0.78) + 246 * cloud * lit + oceanSpec * 220 + fresnel * day * 145;
          cb = sb * lit * (1 - cloud * 0.78) + 255 * cloud * lit + oceanSpec * 245 + fresnel * day * 255;

          // Subtle night-side coastal city lights
          if (ndotl < -0.05 && elev > 0.515 && elev < 0.62 && !polar) {
            const cities = hash3(Math.round(nx * 64), Math.round(ny * 64), Math.round(nz * 64));
            if (cities > 0.945) {
              const cityGlow = Math.min(1, (-ndotl - 0.05) * 4) * (1 - cloud * 0.8);
              cr += 255 * cityGlow * 0.95;
              cg += 205 * cityGlow * 0.78;
              cb += 110 * cityGlow * 0.45;
            }
          }
          // Atmospheric cyan-blue rim scatter
          cr += fresnel * wrapLight * 42;
          cg += fresnel * wrapLight * 135;
          cb += fresnel * wrapLight * 245;
        } else if (kind === "moon") {
          const maria = fbm3(nx * 2.6 + 1.4, ny * 2.6 - 0.8, nz * 2.6, 4);
          const micro = fbm3(nx * 14, ny * 14, nz * 14, 3);
          const base = 186 + (maria > 0.52 ? -34 : 18) + (micro - 0.5) * 40;
          const crater = fbm3(nx * 7.5 + 5, ny * 7.5 + 2, nz * 7.5, 2);
          const rim = crater > 0.68 ? 20 : crater < 0.34 ? -14 : 0;
          // Full-moon radiance ("Noor" = My Light): whole disk glows softly while craters keep relief
          const lit = 0.76 + 0.26 * Math.pow(wrapLight, 0.85);
          const limbBloom = fresnel * 68;
          cr = (base + rim) * 1.03 * lit + limbBloom;
          cg = (base + rim) * 1.01 * lit + limbBloom * 0.96;
          cb = (base + rim) * 0.95 * lit + limbBloom * 0.88;
        } else if (kind === "ringed-rose") {
          const lat = ny * 6.0 + fbm3(nx * 3, ny * 5, nz * 3, 3) * 1.3;
          const band = 0.5 + 0.5 * Math.sin(lat * 2.4);
          const lit = 0.08 + 0.92 * wrapLight;
          cr = (158 + band * 88) * lit + fresnel * wrapLight * 140;
          cg = (72 + band * 76) * lit + fresnel * wrapLight * 95;
          cb = (122 + band * 84) * lit + fresnel * wrapLight * 145;
        } else if (kind === "aurora") {
          const swirl = fbm3(nx * 3.2 + 2, ny * 4.5, nz * 3.2, 4);
          const aur = Math.max(0, Math.sin(ny * 7 + swirl * 3.2)) * (Math.abs(ny) > 0.35 ? 0.55 : 0.25);
          const lit = 0.08 + 0.92 * wrapLight;
          cr = (64 + swirl * 78) * lit + aur * 72 + fresnel * wrapLight * 85;
          cg = (66 + swirl * 92) * lit + aur * 165 + fresnel * wrapLight * 140;
          cb = (156 + swirl * 84) * lit + aur * 195 + fresnel * wrapLight * 240;
        } else {
          // golden
          const tex = fbm3(nx * 3.8 + 4, ny * 4.2, nz * 3.8, 4);
          const lit = 0.1 + 0.9 * Math.pow(Math.max(0, (-ny * 0.72 + nz * 0.68 + 0.22) / 1.22), 0.9);
          cr = (165 + tex * 88) * lit + fresnel * 95;
          cg = (92 + tex * 74) * lit + fresnel * 62;
          cb = (52 + tex * 48) * lit + fresnel * 38;
        }

        data[idx] = Math.max(0, Math.min(255, cr)) | 0;
        data[idx + 1] = Math.max(0, Math.min(255, cg)) | 0;
        data[idx + 2] = Math.max(0, Math.min(255, cb)) | 0;
        data[idx + 3] = Math.round(rimAA * 255);
      }
    }
    octx.putImageData(imgData, 0, 0);
    planetCache.set(key, off);
    return off;
  }

  function drawPlanet(planet, fadeAlpha) {
    if (!planet || fadeAlpha <= 0.01) return;
    const minDim = Math.min(W, H);
    const cx = W * planet.x;
    const cy = H * planet.y + (planet.kind === "earth" ? earthYOffset * H : 0);
    const r = minDim * planet.r * (planet.kind === "earth" ? earthScale : 1);
    if (r < 2) return;

    ctx.save();
    ctx.globalAlpha = fadeAlpha;

    const haloColors = {
      earth: ["rgba(86, 178, 255, 0.42)", "rgba(25, 86, 200, 0)"],
      "ringed-rose": ["rgba(244, 152, 198, 0.28)", "rgba(120, 40, 96, 0)"],
      aurora: ["rgba(120, 178, 255, 0.34)", "rgba(40, 20, 100, 0)"],
      golden: ["rgba(255, 185, 110, 0.36)", "rgba(255, 130, 70, 0)"],
      moon: ["rgba(182, 218, 255, 0.32)", "rgba(40, 80, 160, 0)"],
    };
    if (planet.kind === "moon") {
      const moonHaloR = r * 2.25;
      const moonHalo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, moonHaloR);
      moonHalo.addColorStop(0, "rgba(255, 246, 224, 0.68)");
      moonHalo.addColorStop(0.32, "rgba(232, 238, 255, 0.30)");
      moonHalo.addColorStop(0.65, "rgba(165, 206, 255, 0.11)");
      moonHalo.addColorStop(1, "rgba(40, 80, 160, 0)");
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, moonHaloR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const [h0, h1] = haloColors[planet.kind] || haloColors.moon;
      const haloR = r * 1.38;
      const halo = ctx.createRadialGradient(cx, cy, r * 0.78, cx, cy, haloR);
      halo.addColorStop(0, h0);
      halo.addColorStop(1, h1);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back ring behind planet for ringed-rose
    if (planet.kind === "ringed-rose") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.32);
      ctx.strokeStyle = "rgba(255, 198, 224, 0.28)";
      ctx.lineWidth = Math.max(3, r * 0.18);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.95, r * 0.42, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 224, 240, 0.16)";
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.22, r * 0.48, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const tex = getPlanetTexture(planet.kind, r);
    ctx.drawImage(tex, cx - r, cy - r, r * 2, r * 2);

    // Front ring arc in front of planet
    if (planet.kind === "ringed-rose") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.32);
      ctx.strokeStyle = "rgba(255, 214, 234, 0.46)";
      ctx.lineWidth = Math.max(3, r * 0.18);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.95, r * 0.42, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 232, 244, 0.24)";
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.22, r * 0.48, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildStarfield();
    nextNebulaCanvas = renderNebulaBuffer(currentScene);
    prevNebulaCanvas = null;
    transitionT = 1;
  }

  function spawnMeteor() {
    if (reduceMotion || warpIntensity > 0.25) return;
    const fromLeft = Math.random() > 0.4;
    const startX = fromLeft ? Math.random() * W * 0.6 : W * (0.4 + Math.random() * 0.55);
    const startY = Math.random() * H * 0.45;
    const ang = fromLeft ? 0.35 + Math.random() * 0.35 : Math.PI - (0.35 + Math.random() * 0.35);
    const spd = 650 + Math.random() * 380;
    meteors.push({
      x: startX, y: startY,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      life: 0, maxLife: 0.55 + Math.random() * 0.35, len: 70 + Math.random() * 55,
    });
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const t = now / 1000;

    if (transitionT < 1) transitionT = Math.min(1, transitionT + dt * 1.15);
    warpIntensity += (warpTarget - warpIntensity) * Math.min(1, dt * 4.5);

    if (launchingEarth) {
      launchProgress = Math.min(1, launchProgress + dt / 1.45);
      const p = launchProgress * launchProgress;
      earthScale = 1 - p * 0.72;
      earthYOffset = p * 0.55;
      earthFade = 1 - Math.max(0, (launchProgress - 0.55) / 0.45);
      if (launchProgress >= 1) launchingEarth = false;
    }

    if (prevNebulaCanvas && transitionT < 1) {
      ctx.drawImage(prevNebulaCanvas, 0, 0, W, H);
      ctx.save();
      ctx.globalAlpha = transitionT;
      ctx.drawImage(nextNebulaCanvas, 0, 0, W, H);
      ctx.restore();
    } else if (nextNebulaCanvas) {
      ctx.drawImage(nextNebulaCanvas, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#010207";
      ctx.fillRect(0, 0, W, H);
    }

    const cfg = SCENES[currentScene] || SCENES.heavens;
    const moveScale = reduceMotion ? 0 : 1;

    // Normal multi-layer starfield
    const starVis = Math.max(0.15, 1 - warpIntensity * 0.75);
    for (const s of stars) {
      const depth = s.layer === 0 ? 0.35 : s.layer === 1 ? 0.75 : 1.35;
      s.x += cfg.driftX * 14 * depth * dt * moveScale;
      s.y += cfg.driftY * 14 * depth * dt * moveScale;
      if (s.x < -4) s.x += W + 8;
      if (s.x > W + 4) s.x -= W + 8;
      if (s.y < -4) s.y += H + 8;
      if (s.y > H + 4) s.y -= H + 8;

      const twinkle = reduceMotion ? 1 : 0.62 + 0.38 * Math.sin(t * s.speed + s.phase);
      const a = Math.min(1, s.alpha * twinkle * cfg.brightness * starVis);
      const [r, g, b] = s.color;
      ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.spike && a > 0.55) {
        const spLen = s.r * 4.2;
        ctx.strokeStyle = `rgba(${r},${g},${b},${(a * 0.35).toFixed(2)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x - spLen, s.y);
        ctx.lineTo(s.x + spLen, s.y);
        ctx.moveTo(s.x, s.y - spLen);
        ctx.lineTo(s.x, s.y + spLen);
        ctx.stroke();
      }
    }

    // Current planet/orb
    if (cfg.planet) {
      const pAlpha = (cfg.planet.kind === "earth" ? earthFade : 1) * transitionT * (1 - warpIntensity * 0.85);
      drawPlanet(cfg.planet, pAlpha);
    }

    // Hyperdrive radial lightspeed streaks
    if (warpIntensity > 0.02 && !reduceMotion) {
      const cx = W * 0.5, cy = H * 0.5;
      const maxDist = Math.hypot(cx, cy);
      for (const ws of warpStars) {
        ws.dist += ws.speed * (0.45 + warpIntensity * 1.45) * dt;
        if (ws.dist > 1.08) ws.dist = 0.03 + Math.random() * 0.12;
        const rOuter = ws.dist * maxDist;
        const len = (18 + ws.dist * 175) * warpIntensity;
        const rInner = Math.max(6, rOuter - len);
        const x1 = cx + Math.cos(ws.angle) * rInner;
        const y1 = cy + Math.sin(ws.angle) * rInner;
        const x2 = cx + Math.cos(ws.angle) * rOuter;
        const y2 = cy + Math.sin(ws.angle) * rOuter;
        const [r, g, b] = ws.color;
        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
        grad.addColorStop(1, `rgba(${r},${g},${b},${(0.85 * warpIntensity).toFixed(2)})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = ws.thick;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Shooting stars
    if (now >= nextMeteorAt) {
      spawnMeteor();
      nextMeteorAt = now + 3800 + Math.random() * 4800;
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.life += dt;
      if (m.life >= m.maxLife) { meteors.splice(i, 1); continue; }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const u = m.life / m.maxLife;
      const alpha = (u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8) * 0.85;
      const spd = Math.hypot(m.vx, m.vy) || 1;
      const tx = m.x - (m.vx / spd) * m.len;
      const ty = m.y - (m.vy / spd) * m.len;
      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, `rgba(255,250,240,${alpha.toFixed(2)})`);
      grad.addColorStop(1, "rgba(255,250,240,0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  }

  function setScene(name, withWarp = false, warpMs = 850) {
    if (!SCENES[name]) return;
    if (name === "earth-orbit") {
      earthScale = 1;
      earthYOffset = 0;
      earthFade = 1;
      launchingEarth = false;
      launchProgress = 0;
    }
    if (withWarp && !reduceMotion) {
      warpTarget = 1;
      setTimeout(() => {
        prevNebulaCanvas = nextNebulaCanvas;
        currentScene = name;
        nextNebulaCanvas = renderNebulaBuffer(name);
        transitionT = 0;
        warpTarget = 0;
      }, warpMs * 0.6);
    } else if (name !== currentScene) {
      prevNebulaCanvas = nextNebulaCanvas;
      currentScene = name;
      nextNebulaCanvas = renderNebulaBuffer(name);
      transitionT = 0;
    }
  }

  // Launch sequence: Earth zoom-out -> Hyperdrive -> Fantasy Heavens
  function launchToHeavens(onArrive) {
    if (reduceMotion) {
      setScene("heavens", false);
      if (onArrive) onArrive();
      return;
    }
    launchingEarth = true;
    launchProgress = 0;
    // Engage lightspeed hyperdrive as Earth shrinks behind
    setTimeout(() => {
      warpTarget = 1;
    }, 850);
    // Drop out of hyperdrive into Fantasy Heavens
    setTimeout(() => {
      prevNebulaCanvas = nextNebulaCanvas;
      currentScene = "heavens";
      nextNebulaCanvas = renderNebulaBuffer("heavens");
      transitionT = 0;
      warpTarget = 0;
    }, 2900);
    setTimeout(() => {
      if (onArrive) onArrive();
    }, 3400);
  }

  window.addEventListener("resize", resize);
  resize();
  rafId = requestAnimationFrame(frame);

  window.SpaceBackdrop = {
    setScene,
    launchToHeavens,
    getScene: () => currentScene,
    setWarp: (v) => { warpTarget = v ? 1 : 0; },
  };
})();
