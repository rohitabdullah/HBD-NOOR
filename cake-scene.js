/*
 * Detailed 3D-Projected Cake Stage
 * --------------------------------
 * - Camera smoothly orbits from side profile -> elevated top-down view
 * - Tap 1: Blow out all 5 candles with curling smoke wisps
 * - Tap 2: Animated silver knife slices downward through the cake,
 *          separating a wedge slice to reveal inner sponge & cream layers
 */
(() => {
  "use strict";

  const canvas = document.getElementById("cake-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const promptEl = document.getElementById("cake-prompt");
  const nextBtn = document.getElementById("toFinalBtn");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 0, H = 0;
  let active = false;
  let rafId = null;
  let enterTime = 0;
  let state = "lit"; // "lit" | "blown" | "cutting" | "cut"
  let blowTime = 0;
  let cutTime = 0;
  let onCutDoneCb = null;

  const smoke = [];
  const crumbs = [];

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const easeInOut = (x) => {
    const t = clamp(x, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(280, Math.round(rect.width || Math.min(window.innerWidth * 0.92, 460)));
    H = Math.max(300, Math.round(rect.height || Math.min(window.innerHeight * 0.58, 430)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawSpongeCrossSection(x0, y0, x1, y1, sideH, isShadowSide) {
    ctx.save();
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, isShadowSide ? "#e5c176" : "#f9e0a2");
    grad.addColorStop(1, isShadowSide ? "#cf9f52" : "#edd08a");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x1, y1 + sideH);
    ctx.lineTo(x0, y0 + sideH);
    ctx.closePath();
    ctx.fill();

    // Clip inner layers (raspberry/strawberry jam & vanilla mascarpone filling)
    ctx.clip();
    const dy1 = y1 - y0;
    const drawLayerBand = (frac, thick, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + sideH * frac);
      ctx.lineTo(x1, y1 + sideH * frac);
      ctx.lineTo(x1, y1 + sideH * (frac + thick));
      ctx.lineTo(x0, y0 + sideH * (frac + thick));
      ctx.closePath();
      ctx.fill();
    };
    drawLayerBand(0.28, 0.14, isShadowSide ? "#b64266" : "#de5b83");
    drawLayerBand(0.42, 0.14, isShadowSide ? "#eddcc8" : "#fff7ee");
    drawLayerBand(0.68, 0.14, isShadowSide ? "#b64266" : "#de5b83");

    // Subtle golden sponge crumb texture dots
    ctx.fillStyle = isShadowSide ? "rgba(120,75,25,0.22)" : "rgba(175,115,40,0.18)";
    const steps = 16;
    for (let k = 1; k < steps; k++) {
      const f = k / steps;
      const sx = x0 + (x1 - x0) * f;
      const sy = y0 + dy1 * f + ((k * 37) % 10) * 0.08 * sideH + sideH * 0.08;
      ctx.fillRect(sx, sy, 2, 1.5);
    }
    ctx.restore();
  }

  function drawCylinderTier(cx, bottomY, r, h, tilt, sideGradColors, topColor, dripColor, sliceSep) {
    const ry = r * (0.24 + 0.44 * tilt);
    const sideH = h * (1 - tilt * 0.36);
    const topY = bottomY - sideH;

    // Contact ambient occlusion shadow beneath tier
    ctx.save();
    ctx.fillStyle = "rgba(22, 8, 18, 0.28)";
    ctx.beginPath();
    ctx.ellipse(cx, bottomY + 3, r * 1.03, ry * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rich 3D cylindrical buttercream shading (key light upper-left)
    const grad = ctx.createLinearGradient(cx - r, bottomY, cx + r, bottomY);
    grad.addColorStop(0, sideGradColors[0]);
    grad.addColorStop(0.26, sideGradColors[1]);
    grad.addColorStop(0.62, sideGradColors[2]);
    grad.addColorStop(1, sideGradColors[3]);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, bottomY, r, ry, 0, 0, Math.PI);
    ctx.lineTo(cx - r, topY);
    ctx.ellipse(cx, topY, r, ry, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    // Soft vertical specular buttercream sheen
    const sheen = ctx.createLinearGradient(cx - r * 0.65, topY, cx - r * 0.15, topY);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0.16)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.ellipse(cx, bottomY, r, ry, 0, 0, Math.PI);
    ctx.lineTo(cx - r, topY);
    ctx.ellipse(cx, topY, r, ry, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    // Inner cut faces when sliced
    if (sliceSep > 0.02) {
      const a1 = 0.28, a2 = 0.88;
      drawSpongeCrossSection(cx, topY, cx + Math.cos(a1) * r, topY + Math.sin(a1) * ry, sideH, false);
      drawSpongeCrossSection(cx, topY, cx + Math.cos(a2) * r, topY + Math.sin(a2) * ry, sideH, true);
    }

    // Smooth glossy ganache drips with highlights
    const dripCount = 13;
    for (let i = 0; i < dripCount; i++) {
      const ang = (i / (dripCount - 1)) * Math.PI;
      if (sliceSep > 0.15 && ang > 0.28 && ang < 0.88) continue;
      const dx = cx + Math.cos(ang) * (r * 0.992);
      const dy = topY + Math.sin(ang) * (ry * 0.992);
      const dripLen = (i % 3 === 0 ? 0.42 : i % 2 === 0 ? 0.26 : 0.17) * sideH;
      const dr = Math.max(4, r * 0.082);

      const dGrad = ctx.createLinearGradient(dx - dr, dy, dx + dr, dy + dripLen);
      dGrad.addColorStop(0, dripColor);
      dGrad.addColorStop(1, "rgba(224, 200, 194, 0.92)");
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.ellipse(dx, dy + dripLen * 0.42, dr, dripLen * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.arc(dx - dr * 0.24, dy + dripLen * 0.25, Math.max(1.1, dr * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }

    // Lit radial top frosting surface
    const topGrad = ctx.createRadialGradient(cx - r * 0.28, topY - ry * 0.25, r * 0.08, cx, topY, r);
    topGrad.addColorStop(0, "#ffffff");
    topGrad.addColorStop(0.55, topColor);
    topGrad.addColorStop(1, sideGradColors[1]);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(cx, topY, r, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp rim highlight
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Missing wedge void on top
    if (sliceSep > 0.02) {
      ctx.fillStyle = "#331c24";
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.ellipse(cx, topY, r + 1, ry + 1, 0, 0.28, 0.88);
      ctx.closePath();
      ctx.fill();
    }

    // Pearled buttercream piping border
    const pearls = 20;
    for (let i = 0; i < pearls; i++) {
      const ang = (i / pearls) * Math.PI * 2;
      if (sliceSep > 0.15 && ang > 0.28 && ang < 0.88) continue;
      const px = cx + Math.cos(ang) * (r * 0.945);
      const py = topY + Math.sin(ang) * (ry * 0.945);
      const pr = Math.max(2.3, r * 0.042);
      const pGrad = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr);
      pGrad.addColorStop(0, "#ffffff");
      pGrad.addColorStop(1, i % 2 === 0 ? "#eddcd4" : "#f5c78e");
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    return { topY, ry, sideH };
  }

  function drawSeparatedSlice(cx, bottomY, r, h, tilt, sliceSep, sideColors, topColor) {
    if (sliceSep <= 0.01) return;
    const ry = r * (0.24 + 0.44 * tilt);
    const sideH = h * (1 - tilt * 0.36);
    const midAng = 0.58;
    const ox = Math.cos(midAng) * sliceSep * (r * 0.56);
    const oy = Math.sin(midAng) * sliceSep * (ry * 0.62) + sliceSep * 11;
    const scx = cx + ox;
    const sby = bottomY + oy;
    const sty = sby - sideH;
    const a1 = 0.28, a2 = 0.88;

    ctx.save();
    // Soft shadow under separated slice
    ctx.fillStyle = "rgba(15, 5, 14, 0.35)";
    ctx.beginPath();
    ctx.moveTo(scx, sby + 4);
    ctx.ellipse(scx, sby + 4, r * 1.01, ry * 1.01, 0, a1, a2);
    ctx.closePath();
    ctx.fill();

    // Outer curved frosting edge of slice
    const edgeGrad = ctx.createLinearGradient(scx + Math.cos(a2) * r, sby, scx + Math.cos(a1) * r, sby);
    edgeGrad.addColorStop(0, sideColors[2]);
    edgeGrad.addColorStop(1, sideColors[1]);
    ctx.fillStyle = edgeGrad;
    ctx.beginPath();
    ctx.ellipse(scx, sby, r, ry, 0, a1, a2);
    ctx.lineTo(scx + Math.cos(a2) * r, sty + Math.sin(a2) * ry);
    ctx.ellipse(scx, sty, r, ry, 0, a2, a1, true);
    ctx.closePath();
    ctx.fill();

    // Detailed multi-layer sponge cross-section on slice
    drawSpongeCrossSection(scx, sty, scx + Math.cos(a2) * r, sty + Math.sin(a2) * ry, sideH, false);

    // Top icing wedge with highlight
    const topGrad = ctx.createLinearGradient(scx, sty, scx + r * 0.7, sty + ry * 0.7);
    topGrad.addColorStop(0, "#ffffff");
    topGrad.addColorStop(1, topColor);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.moveTo(scx, sty);
    ctx.ellipse(scx, sty, r, ry, 0, a1, a2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStrawberry(x, y, size) {
    ctx.save();
    // Grounding shadow
    ctx.fillStyle = "rgba(45, 12, 20, 0.3)";
    ctx.beginPath();
    ctx.ellipse(x + 1, y + size * 0.65, size * 0.7, size * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    const sGrad = ctx.createRadialGradient(x - size * 0.25, y - size * 0.3, size * 0.1, x, y, size);
    sGrad.addColorStop(0, "#ff7890");
    sGrad.addColorStop(0.45, "#df294c");
    sGrad.addColorStop(1, "#8c1028");
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.72, y - size * 0.35);
    ctx.quadraticCurveTo(x, y - size * 0.85, x + size * 0.72, y - size * 0.35);
    ctx.quadraticCurveTo(x + size * 0.65, y + size * 0.82, x, y + size * 0.92);
    ctx.quadraticCurveTo(x - size * 0.65, y + size * 0.82, x - size * 0.72, y - size * 0.35);
    ctx.fill();

    // Glossy berry glaze reflection
    ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
    ctx.beginPath();
    ctx.ellipse(x - size * 0.25, y - size * 0.18, size * 0.14, size * 0.26, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Leafy green calyx
    ctx.fillStyle = "#3f8d53";
    ctx.beginPath();
    ctx.ellipse(x - size * 0.22, y - size * 0.66, size * 0.36, size * 0.18, -0.35, 0, Math.PI * 2);
    ctx.ellipse(x + size * 0.22, y - size * 0.66, size * 0.36, size * 0.18, 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffe5a3";
    ctx.fillRect(x - 2.2, y - 1, 1.3, 1.8);
    ctx.fillRect(x + 1.8, y + 1.5, 1.3, 1.8);
    ctx.fillRect(x - 0.3, y + 3.8, 1.3, 1.8);
    ctx.restore();
  }

  function drawCandle(x, baseY, h, color, lit, t, idx) {
    ctx.save();
    // Base wax shadow
    ctx.fillStyle = "rgba(50, 20, 30, 0.26)";
    ctx.beginPath();
    ctx.ellipse(x, baseY + 1, 5.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D cylindrical candle body
    const cGrad = ctx.createLinearGradient(x - 4, baseY, x + 4, baseY);
    cGrad.addColorStop(0, "rgba(255,255,255,0.85)");
    cGrad.addColorStop(0.35, color);
    cGrad.addColorStop(1, "rgba(70, 50, 65, 0.55)");
    ctx.fillStyle = color;
    ctx.fillRect(x - 4, baseY - h, 8, h);
    ctx.fillStyle = cGrad;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x - 4, baseY - h, 8, h);
    ctx.globalAlpha = 1;

    // Gold spiral ribbon bands
    ctx.fillStyle = "rgba(255, 240, 200, 0.65)";
    ctx.fillRect(x - 4, baseY - h * 0.72, 8, 2.5);
    ctx.fillRect(x - 4, baseY - h * 0.38, 8, 2.5);

    // Melted wax lip
    ctx.fillStyle = "#fff9f0";
    ctx.beginPath();
    ctx.ellipse(x, baseY - h, 4.3, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wick
    ctx.strokeStyle = "#3a2520";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x, baseY - h - 5.5);
    ctx.stroke();

    if (lit) {
      const sway = Math.sin(t * 7.5 + idx * 1.3) * 1.4;
      const fy = baseY - h - 6;
      const halo = ctx.createRadialGradient(x + sway, fy - 8, 1, x + sway, fy - 8, 22);
      halo.addColorStop(0, "rgba(255, 214, 120, 0.65)");
      halo.addColorStop(0.5, "rgba(255, 145, 50, 0.2)");
      halo.addColorStop(1, "rgba(255, 120, 40, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x + sway, fy - 8, 22, 0, Math.PI * 2);
      ctx.fill();

      const fGrad = ctx.createLinearGradient(x, fy, x + sway, fy - 18);
      fGrad.addColorStop(0, "#ff7a18");
      fGrad.addColorStop(0.6, "#ffb732");
      fGrad.addColorStop(1, "#fff0a8");
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(x, fy);
      ctx.quadraticCurveTo(x - 6, fy - 8, x + sway, fy - 18);
      ctx.quadraticCurveTo(x + 6, fy - 8, x, fy);
      ctx.fill();

      ctx.fillStyle = "#4888ff";
      ctx.beginPath();
      ctx.ellipse(x + sway * 0.25, fy - 2.5, 1.8, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fff8d2";
      ctx.beginPath();
      ctx.ellipse(x + sway * 0.45, fy - 7, 2.1, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (state === "blown" && performance.now() - blowTime < 1400) {
      // Glowing red wick ember just after blowing
      ctx.fillStyle = "#ff6a2b";
      ctx.beginPath();
      ctx.arc(x, baseY - h - 5.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawKnife(cx, topY, r, ry, cutProgress) {
    if (cutProgress <= 0 || cutProgress >= 1) return;
    let kx = cx + r * 0.9;
    let ky = topY - 85;
    let ang = -0.35;
    if (cutProgress < 0.3) {
      const u = easeOutCubic(cutProgress / 0.3);
      kx = cx + r * 1.4 - u * r * 0.72;
      ky = topY - 110 + u * 65;
      ang = -0.55 + u * 0.25;
    } else if (cutProgress < 0.72) {
      const u = easeInOut((cutProgress - 0.3) / 0.42);
      kx = cx + r * 0.68 - u * r * 0.25;
      ky = topY - 45 + u * 72 + Math.sin(u * Math.PI * 3) * 4;
      ang = -0.3 + u * 0.16;
    } else {
      const u = easeOutCubic((cutProgress - 0.72) / 0.28);
      kx = cx + r * 0.43 + u * r * 1.1;
      ky = topY + 27 - u * 95;
      ang = -0.14 - u * 0.3;
    }

    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(ang);
    // Brushed steel blade with mirror bevel highlight
    const blade = ctx.createLinearGradient(-84, -6, 0, 9);
    blade.addColorStop(0, "#ffffff");
    blade.addColorStop(0.35, "#dce5ef");
    blade.addColorStop(0.65, "#9fb0c4");
    blade.addColorStop(1, "#e8eef5");
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(-80, -2.5);
    ctx.quadraticCurveTo(-92, 1.5, -76, 8.5);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();

    // Spine specular edge
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-2, -4.5);
    ctx.lineTo(-78, -2);
    ctx.stroke();

    // Chamfered brass bolster + contoured pearl handle
    const handle = ctx.createLinearGradient(0, -6, 0, 7);
    handle.addColorStop(0, "#d85a7f");
    handle.addColorStop(0.45, "#f488aa");
    handle.addColorStop(1, "#8f2c4c");
    ctx.fillStyle = handle;
    ctx.beginPath();
    ctx.roundRect(0, -5.5, 46, 11.5, 5.5);
    ctx.fill();
    ctx.fillStyle = "#f2c66d";
    ctx.fillRect(-3, -6.5, 5.5, 13.5);
    ctx.restore();
  }

  function frame(now) {
    if (!active) { rafId = null; return; }
    rafId = requestAnimationFrame(frame);
    const t = now / 1000;
    const elapsed = (now - enterTime) / 1000;

    ctx.clearRect(0, 0, W, H);

    const camProgress = reduceMotion ? 1 : easeInOut(elapsed / 2.5);
    const tilt = 0.14 + camProgress * 0.54;

    const cx = W * 0.5;
    const standY = H * (0.76 + tilt * 0.06);
    const baseR = Math.min(W * 0.34, 128);

    let sliceSep = 0;
    let cutProgress = 0;
    if (state === "cutting") {
      cutProgress = clamp((now - cutTime) / 1700, 0, 1);
      if (cutProgress > 0.55) {
        sliceSep = easeOutCubic((cutProgress - 0.55) / 0.45);
      }
      if (cutProgress >= 1) {
        state = "cut";
        sliceSep = 1;
        if (promptEl) promptEl.textContent = "Happy Birthday, Noori! Make a sweet wish 🎂💖";
        if (nextBtn) nextBtn.classList.add("show");
        if (typeof onCutDoneCb === "function") onCutDoneCb();
      }
    } else if (state === "cut") {
      sliceSep = 1;
    }

    // Porcelain & champagne-gold pedestal stand with realistic shadow
    const baseShadow = ctx.createRadialGradient(cx, standY + 28, baseR * 0.1, cx, standY + 28, baseR * 0.72);
    baseShadow.addColorStop(0, "rgba(0, 0, 0, 0.48)");
    baseShadow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = baseShadow;
    ctx.beginPath();
    ctx.ellipse(cx, standY + 28, baseR * 0.72, baseR * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    const colGrad = ctx.createLinearGradient(cx - 15, standY, cx + 15, standY);
    colGrad.addColorStop(0, "#9a828f");
    colGrad.addColorStop(0.35, "#f4eaee");
    colGrad.addColorStop(1, "#705d68");
    ctx.fillStyle = colGrad;
    ctx.fillRect(cx - 14, standY - 4, 28, 30);

    const plateGrad = ctx.createRadialGradient(cx - baseR * 0.28, standY - 4, baseR * 0.1, cx, standY, baseR * 1.16);
    plateGrad.addColorStop(0, "#ffffff");
    plateGrad.addColorStop(0.75, "#efe4ea");
    plateGrad.addColorStop(1, "#cbb6c2");
    ctx.fillStyle = plateGrad;
    ctx.beginPath();
    ctx.ellipse(cx, standY, baseR * 1.15, baseR * (0.28 + 0.44 * tilt), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(235, 198, 130, 0.72)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Tier 1 (Pistachio sage buttercream)
    const t1 = drawCylinderTier(
      cx, standY - 2, baseR, 58, tilt,
      ["#6f9975", "#a3cfa8", "#82ad88", "#507356"], "#eaf7ec", "#fffaf5", sliceSep
    );
    drawSeparatedSlice(cx, standY - 2, baseR, 58, tilt, sliceSep, ["#6f9975", "#a3cfa8", "#82ad88", "#507356"], "#eaf7ec");

    // Tier 2 (Rose-velvet buttercream)
    const t2 = drawCylinderTier(
      cx, t1.topY + 2, baseR * 0.78, 50, tilt,
      ["#cf6885", "#f8a8be", "#df7d9a", "#9c405c"], "#ffe0ea", "#fffaf6", sliceSep
    );
    drawSeparatedSlice(cx, t1.topY + 2, baseR * 0.78, 50, tilt, sliceSep, ["#cf6885", "#f8a8be", "#df7d9a", "#9c405c"], "#ffe0ea");

    // Tier 3 (Champagne vanilla caramel buttercream)
    const t3 = drawCylinderTier(
      cx, t2.topY + 2, baseR * 0.56, 44, tilt,
      ["#d59e62", "#ffdfb4", "#e3b277", "#a5723c"], "#fff5e7", "#ffffff", sliceSep
    );
    drawSeparatedSlice(cx, t2.topY + 2, baseR * 0.56, 44, tilt, sliceSep, ["#d59e62", "#ffdfb4", "#e3b277", "#a5723c"], "#fff5e7");

    // Strawberries arranged around the top tier
    const r3 = baseR * 0.56;
    const berryAngles = [0.4, 1.8, 3.1, 4.4, 5.6];
    berryAngles.forEach((a) => {
      if (sliceSep > 0.15 && a > 0.25 && a < 0.9) return;
      const bx = cx + Math.cos(a) * (r3 * 0.62);
      const by = t3.topY + Math.sin(a) * (t3.ry * 0.62);
      drawStrawberry(bx, by - 4, 7.5);
    });

    // 5 Detailed Candles
    const lit = state === "lit";
    const candleOffsets = [
      [-0.36, -0.15, "#fff7ec"],
      [-0.18, 0.18, "#9bc49f"],
      [0, -0.05, "#f79bb4"],
      [0.18, 0.16, "#9bc49f"],
      [0.35, -0.14, "#ffd484"],
    ];
    candleOffsets.forEach(([ox, oy, col], idx) => {
      const kx = cx + ox * r3;
      const ky = t3.topY + oy * t3.ry;
      drawCandle(kx, ky, idx === 2 ? 38 : 31, col, lit, t, idx);
    });

    // Smoke wisps after blowing candles
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      s.y -= s.vy * 0.016;
      s.x += Math.sin(t * 4 + s.phase) * 0.5;
      s.r += 0.18;
      s.a -= 0.012;
      if (s.a <= 0) { smoke.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(245, 238, 245, ${s.a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Knife cutting animation
    if (state === "cutting") {
      drawKnife(cx, t3.topY, baseR, t3.ry, cutProgress);
    }
  }

  function handleCakeTap() {
    if (state === "lit") {
      state = "blown";
      blowTime = performance.now();
      // Spawn curling smoke wisps above each candle
      const cx = W * 0.5;
      const r3 = Math.min(W * 0.34, 128) * 0.56;
      const baseY = H * 0.42;
      [-0.36, -0.18, 0, 0.18, 0.35].forEach((ox) => {
        for (let k = 0; k < 5; k++) {
          smoke.push({
            x: cx + ox * r3 + (Math.random() - 0.5) * 6,
            y: baseY - k * 5,
            vy: 26 + Math.random() * 18,
            r: 3 + Math.random() * 3,
            a: 0.55,
            phase: Math.random() * 6.28,
          });
        }
      });
      if (promptEl) promptEl.textContent = "Candles blown! Now tap again to cut a slice 🔪";
    } else if (state === "blown") {
      state = "cutting";
      cutTime = performance.now();
      if (promptEl) promptEl.textContent = "Slicing your birthday cake… ✨";
    }
  }

  canvas.addEventListener("click", handleCakeTap);
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleCakeTap();
    }
  });

  window.addEventListener("resize", () => {
    if (active) resize();
  });

  window.CakeScene = {
    start(onCutDone) {
      onCutDoneCb = onCutDone;
      active = true;
      state = "lit";
      smoke.length = 0;
      crumbs.length = 0;
      enterTime = performance.now();
      if (promptEl) promptEl.textContent = "Tap the cake to blow out the candles 🎂";
      if (nextBtn) nextBtn.classList.remove("show");
      resize();
      if (!rafId) rafId = requestAnimationFrame(frame);
    },
    stop() {
      active = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    },
  };
})();
