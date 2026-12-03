(() => {
  "use strict";

  const bgm = document.getElementById("bgm");
  const audioToggle = document.getElementById("audio-toggle");
  const cockpitHud = document.getElementById("cockpit-hud");
  const cockpitSector = document.getElementById("cockpit-sector");

  const stageLights = document.getElementById("stage-lights");
  const lightsBtn = document.getElementById("lights-btn");
  const stageReveal = document.getElementById("stage-reveal");
  const riddleModal = document.getElementById("riddle-modal");
  const riddleCard = riddleModal ? riddleModal.querySelector(".riddle-card") : null;
  const riddleForm = document.getElementById("riddle-form");
  const riddleInput = document.getElementById("riddle-input");
  const riddleFeedback = document.getElementById("riddle-feedback");
  const hintBtn = document.getElementById("hint-btn");
  const hintText = document.getElementById("hint-text");

  const stageIntro = document.getElementById("stage-intro");
  const stageFireworks = document.getElementById("stage-fireworks");
  const stageCake = document.getElementById("stage-cake");
  const stageFinal = document.getElementById("stage-final");

  let musicPlaying = false;
  function updateAudioUi() {
    if (!audioToggle) return;
    audioToggle.setAttribute("aria-pressed", String(musicPlaying));
  }

  function startBgm() {
    if (!bgm) return;
    bgm.volume = 0.65;
    const p = bgm.play();
    musicPlaying = true;
    updateAudioUi();
    if (p && p.catch) {
      p.catch(() => {
        musicPlaying = false;
        updateAudioUi();
      });
    }
  }

  if (audioToggle && bgm) {
    audioToggle.addEventListener("click", () => {
      if (bgm.paused) startBgm();
      else {
        bgm.pause();
        musicPlaying = false;
        updateAudioUi();
      }
    });
  }

  function setHud(sectorText, warping = false) {
    if (cockpitSector) cockpitSector.textContent = sectorText;
    if (cockpitHud) cockpitHud.classList.toggle("is-warping", warping);
  }

  function showStage(target) {
    [stageLights, stageReveal, stageIntro, stageFireworks, stageCake, stageFinal].forEach((s) => {
      if (s && s !== target) s.hidden = true;
    });
    if (target) target.hidden = false;
  }

  function warpToStage(sceneName, sectorName, targetStage, onReady) {
    // Brief interplanetary warp jump between sections
    showStage(null);
    setHud("WARP JUMP IN PROGRESS...", true);
    if (window.SpaceBackdrop) window.SpaceBackdrop.setScene(sceneName, true, 850);
    setTimeout(() => {
      setHud(sectorName, false);
      showStage(targetStage);
      if (typeof onReady === "function") onReady();
    }, 880);
  }

  // ---------- Stage 0: Earth Orbit -> Lightspeed Hyperdrive -> Fantasy Heavens ----------
  if (lightsBtn) {
    lightsBtn.addEventListener("click", () => {
      startBgm();
      if (audioToggle) audioToggle.hidden = false;
      stageLights.classList.add("fade-out");
      setTimeout(() => { stageLights.hidden = true; }, 650);

      setHud("LEAVING EARTH ORBIT...", true);
      setTimeout(() => setHud("LIGHTSPEED HYPERDRIVE", true), 850);

      if (window.SpaceBackdrop) {
        window.SpaceBackdrop.launchToHeavens(() => {
          setHud("SECTOR: FANTASY HEAVENS", false);
          stageReveal.hidden = false;
          if (window.AsciiReveal) {
            window.AsciiReveal.start(() => {
              if (riddleModal) {
                riddleModal.hidden = false;
                if (riddleInput) setTimeout(() => riddleInput.focus(), 180);
              }
            });
          }
        });
      }
    });
  }

  // ---------- Stage 0.5: Dark Riddle Popup ----------
  let wrongTries = 0;
  const WRONG_REPLIES = [
    "Close, birthday girl — think a little softer.",
    "Almost! Think of what only I call you.",
    "Tap the hint right below — you'll smile.",
  ];

  const normalizeAnswer = (raw) =>
    String(raw || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  if (riddleForm && riddleInput) {
    riddleForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = normalizeAnswer(riddleInput.value);
      if (val === "noori" || val === "my light" || val === "mylight") {
        riddleFeedback.textContent = "Happy Birthday, Noori!";
        riddleInput.blur();
        setTimeout(() => {
          if (window.AsciiReveal) window.AsciiReveal.stop();
          riddleModal.hidden = true;
          enterIntroStage();
        }, 280);
        return;
      }

      riddleFeedback.textContent = WRONG_REPLIES[Math.min(wrongTries, WRONG_REPLIES.length - 1)];
      wrongTries++;
      if (hintBtn && wrongTries >= 1) hintBtn.hidden = false;
      if (riddleCard) {
        riddleCard.classList.remove("shake");
        void riddleCard.offsetWidth;
        riddleCard.classList.add("shake");
      }
      riddleInput.focus();
    });
  }

  if (hintBtn && hintText) {
    hintBtn.addEventListener("click", () => {
      hintText.hidden = false;
      hintBtn.hidden = true;
    });
  }

  // ---------- Stage 1: Planet Rosa (Birthday-main/index.html) ----------
  const decorations = document.getElementById("decorations");
  const messageContainer = document.getElementById("messageContainer");
  const initialMessage = document.getElementById("initialMessage");
  const secondMessage = document.getElementById("secondMessage");
  const enterButton = document.getElementById("enterButton");
  const gifContainer = document.getElementById("gifContainer");
  let introOpened = false;

  function buildBubbles() {
    if (!decorations || decorations.childElementCount > 0) return;
    for (let i = 0; i < 18; i++) {
      const bubble = document.createElement("div");
      bubble.className = "bubble";
      const size = Math.random() * 54 + 20;
      bubble.style.width = `${size}px`;
      bubble.style.height = `${size}px`;
      bubble.style.left = `${Math.random() * 100}%`;
      bubble.style.animationDuration = `${Math.random() * 10 + 10}s`;
      bubble.style.animationDelay = `${Math.random() * 12}s`;
      decorations.appendChild(bubble);
    }
  }

  function createHearts() {
    if (!messageContainer) return;
    const emojis = ["❤️", "💖", "💕", "💓", "💗", "💘", "💝", "🌸", "✨"];
    const rect = messageContainer.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      setTimeout(() => {
        const h = document.createElement("div");
        h.className = "floating-heart-emoji";
        h.textContent = emojis[Math.floor(Math.random() * emojis.length)];
        h.style.fontSize = `${Math.random() * 16 + 14}px`;
        h.style.left = `${rect.left + Math.random() * rect.width}px`;
        h.style.top = `${rect.top + rect.height * 0.8}px`;
        h.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 90)}px`);
        h.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 50)}deg`);
        document.body.appendChild(h);
        setTimeout(() => h.remove(), 2700);
      }, i * 85);
    }
  }

  function enterIntroStage() {
    warpToStage("rose-nebula", "PLANET ROSA · ROSE NEBULA", stageIntro, buildBubbles);
  }

  function openIntroMessage() {
    if (introOpened) {
      createHearts();
      return;
    }
    introOpened = true;
    initialMessage.style.opacity = "0";
    setTimeout(() => {
      initialMessage.classList.add("hidden-msg");
      secondMessage.classList.remove("hidden-msg");
      if (enterButton) enterButton.classList.add("visible");
      if (gifContainer) gifContainer.classList.add("visible");
    }, 320);
    createHearts();
  }

  if (messageContainer) {
    messageContainer.addEventListener("click", openIntroMessage);
    messageContainer.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openIntroMessage();
      }
    });
  }

  if (enterButton) {
    enterButton.addEventListener("click", () => {
      createHearts();
      setTimeout(enterFireworksStage, 260);
    });
  }

  // ---------- Stage 2: Planet Aurora (Automatic Fireworks + Cut Cake CTA) ----------
  const starCanvas = document.getElementById("starCanvas");
  const petalsCanvas = document.getElementById("petalsCanvas");
  const fireworksCanvas = document.getElementById("fireworksCanvas");
  const heartsContainer = document.getElementById("heartsContainer");
  const birthdayText = document.getElementById("birthdayText");
  const romanticMessage = document.getElementById("romanticMessage");
  const toCakeBtn = document.getElementById("toCakeBtn");

  let fwRunning = false;
  let fwRaf = null;
  let fwTimers = [];

  function enterFireworksStage() {
    warpToStage("aurora-deep", "PLANET AURORA · CELEBRATION SKY", stageFireworks, startFireworksShow);
  }

  function startFireworksShow() {
    fwRunning = true;
    const sCtx = starCanvas.getContext("2d");
    const pCtx = petalsCanvas.getContext("2d");
    const fCtx = fireworksCanvas.getContext("2d");

    function sizeAll() {
      const w = window.innerWidth, h = window.innerHeight;
      starCanvas.width = petalsCanvas.width = fireworksCanvas.width = w;
      starCanvas.height = petalsCanvas.height = fireworksCanvas.height = h;
    }
    sizeAll();
    window.addEventListener("resize", sizeAll);

    const petals = Array.from({ length: 42 }, () => ({
      x: Math.random() * petalsCanvas.width,
      y: Math.random() * petalsCanvas.height - petalsCanvas.height,
      size: Math.random() * 14 + 8,
      sy: Math.random() * 1.1 + 0.5,
      sx: Math.random() * 1.6 - 0.8,
      rot: Math.random() * 360,
      vrot: Math.random() * 2 - 1,
      opacity: Math.random() * 0.5 + 0.45,
      r: Math.floor(Math.random() * 55) + 200,
      g: Math.floor(Math.random() * 50),
      b: Math.floor(Math.random() * 80) + 50,
    }));

    const fireworks = [];
    function spawnFirework() {
      if (!fwRunning) return;
      const isHeart = Math.random() < 0.38;
      const sx = Math.random() * fireworksCanvas.width;
      const sy = fireworksCanvas.height;
      const dx = isHeart
        ? Math.random() * (fireworksCanvas.width * 0.76) + fireworksCanvas.width * 0.12
        : Math.random() * fireworksCanvas.width;
      const dy = Math.random() * (fireworksCanvas.height * 0.5) + fireworksCanvas.height * 0.1;
      fireworks.push({
        x: sx, y: sy, dx, dy,
        vx: (dx - sx) / 85, vy: (dy - sy) / 85,
        isHeart, exploded: false, trail: [], particles: [],
        color: isHeart
          ? { r: Math.floor(Math.random() * 55) + 200, g: Math.floor(Math.random() * 50), b: Math.floor(Math.random() * 80) + 60 }
          : { r: Math.floor(Math.random() * 180) + 75, g: Math.floor(Math.random() * 180) + 75, b: Math.floor(Math.random() * 255) },
      });
    }

    function addFloatingHeart() {
      if (!fwRunning || !heartsContainer) return;
      const heart = document.createElement("div");
      heart.className = "fw-heart";
      heart.style.left = `${Math.random() * 88 + 6}%`;
      heart.style.top = `${Math.random() * 75 + 15}%`;
      heart.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 90)}px`);
      const g = Math.floor(Math.random() * 90), b = Math.floor(Math.random() * 110);
      heart.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="rgba(255,${g},${b},0.85)"/></svg>`;
      heartsContainer.appendChild(heart);
      setTimeout(() => heart.remove(), 4600);
    }

    // Automatic continuous fireworks & floating hearts (no manual Celebrate button needed)
    spawnFirework();
    fwTimers.push(setInterval(spawnFirework, 680));
    fwTimers.push(setInterval(addFloatingHeart, 480));

    function tick() {
      if (!fwRunning) return;
      fwRaf = requestAnimationFrame(tick);

      sCtx.clearRect(0, 0, starCanvas.width, starCanvas.height);

      pCtx.clearRect(0, 0, petalsCanvas.width, petalsCanvas.height);
      for (const pt of petals) {
        pt.y += pt.sy;
        pt.x += Math.sin(pt.y * 0.01) + pt.sx;
        pt.rot += pt.vrot;
        if (pt.y > petalsCanvas.height + 20) { pt.y = -20; pt.x = Math.random() * petalsCanvas.width; }
        pCtx.save();
        pCtx.translate(pt.x, pt.y);
        pCtx.rotate((pt.rot * Math.PI) / 180);
        pCtx.beginPath();
        pCtx.moveTo(0, 0);
        pCtx.bezierCurveTo(pt.size / 2, -pt.size / 4, pt.size, -pt.size / 2, 0, -pt.size);
        pCtx.bezierCurveTo(-pt.size, -pt.size / 2, -pt.size / 2, -pt.size / 4, 0, 0);
        pCtx.fillStyle = `rgba(${pt.r},${pt.g},${pt.b},${pt.opacity})`;
        pCtx.fill();
        pCtx.restore();
      }

      fCtx.globalCompositeOperation = "destination-out";
      fCtx.fillStyle = "rgba(0, 0, 0, 0.18)";
      fCtx.fillRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);
      fCtx.globalCompositeOperation = "source-over";

      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];
        if (!fw.exploded) {
          fw.x += fw.vx;
          fw.y += fw.vy;
          fw.trail.push({ x: fw.x, y: fw.y, a: 1 });
          for (let j = fw.trail.length - 1; j >= 0; j--) {
            fw.trail[j].a -= 0.03;
            if (fw.trail[j].a <= 0) fw.trail.splice(j, 1);
            else {
              fCtx.fillStyle = `rgba(${fw.color.r},${fw.color.g},${fw.color.b},${fw.trail[j].a})`;
              fCtx.beginPath();
              fCtx.arc(fw.trail[j].x, fw.trail[j].y, 2, 0, Math.PI * 2);
              fCtx.fill();
            }
          }
          if (Math.hypot(fw.x - fw.dx, fw.y - fw.dy) < 12 || fw.y <= fw.dy) {
            fw.exploded = true;
            if (fw.isHeart) {
              for (let k = 0; k < 110; k++) {
                const ang = (k / 110) * Math.PI * 2;
                const hx = 16 * Math.pow(Math.sin(ang), 3);
                const hy = -(13 * Math.cos(ang) - 5 * Math.cos(2 * ang) - 2 * Math.cos(3 * ang) - Math.cos(4 * ang));
                const scale = Math.random() * 0.09 + 0.05;
                fw.particles.push({ x: fw.x, y: fw.y, vx: hx * scale * 2.6, vy: hy * scale * 2.6, r: Math.random() * 2.5 + 1, life: 95, max: 95 });
              }
            } else {
              for (let k = 0; k < 80; k++) {
                fw.particles.push({ x: fw.x, y: fw.y, vx: (Math.random() - 0.5) * 7.5, vy: (Math.random() - 0.5) * 7.5, r: Math.random() * 2.5 + 1, life: 90, max: 90 });
              }
            }
          }
        } else {
          for (let j = fw.particles.length - 1; j >= 0; j--) {
            const pt = fw.particles[j];
            pt.vy += 0.04;
            pt.vx *= 0.97;
            pt.vy *= 0.97;
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.life--;
            if (pt.life <= 0) { fw.particles.splice(j, 1); continue; }
            const a = pt.life / pt.max;
            fCtx.fillStyle = `rgba(${fw.color.r},${fw.color.g},${fw.color.b},${a})`;
            fCtx.beginPath();
            fCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            fCtx.fill();
          }
          if (fw.particles.length === 0) fireworks.splice(i, 1);
        }
      }
    }
    tick();

    if (birthdayText) {
      const words = "Happy Birthday, Noori".split(" ");
      birthdayText.textContent = "";
      let letterIdx = 0;
      words.forEach((word, wIdx) => {
        const wordWrap = document.createElement("span");
        wordWrap.style.display = "inline-block";
        wordWrap.style.whiteSpace = "nowrap";
        [...word].forEach((ch) => {
          const span = document.createElement("span");
          span.textContent = ch;
          span.className = "letter";
          span.style.animationDelay = `${0.5 + letterIdx * 0.06}s`;
          wordWrap.appendChild(span);
          letterIdx++;
        });
        birthdayText.appendChild(wordWrap);
        if (wIdx < words.length - 1) birthdayText.appendChild(document.createTextNode(" "));
      });
    }

    fwTimers.push(setTimeout(() => { if (romanticMessage) romanticMessage.classList.add("visible"); }, 1600));
    fwTimers.push(setTimeout(() => { if (toCakeBtn) toCakeBtn.classList.add("show"); }, 2200));
  }

  function stopFireworks() {
    fwRunning = false;
    if (fwRaf) { cancelAnimationFrame(fwRaf); fwRaf = null; }
    fwTimers.forEach((id) => { clearTimeout(id); clearInterval(id); });
    fwTimers = [];
  }

  if (toCakeBtn) {
    toCakeBtn.addEventListener("click", () => {
      stopFireworks();
      warpToStage("golden-dawn", "PLANET SOLIS · CAKE ORBIT", stageCake, () => {
        if (window.CakeScene) {
          window.CakeScene.start(() => spawnRibbonsBurst());
        }
      });
    });
  }

  // ---------- Stage 3 Ribbons & Stage 4 Final Card ----------
  let ribbonInterval = null;
  let ribbonStopTimer = null;

  const RIBBON_COLORS = [
    "linear-gradient(45deg, #FF9ECD, #FF71B6)",
    "linear-gradient(45deg, #FFB7E0, #FF8AC7)",
    "linear-gradient(45deg, #E0C3FC, #BDE0FE)",
    "linear-gradient(45deg, #B5EAD7, #C7F9CC)",
    "linear-gradient(45deg, #FFDAC1, #FFE5D9)",
  ];

  function createRibbon() {
    if (!stageCake || stageCake.hidden) return;
    const r = document.createElement("div");
    r.className = "ribbon";
    r.style.left = `${Math.random() * window.innerWidth}px`;
    r.style.background = RIBBON_COLORS[Math.floor(Math.random() * RIBBON_COLORS.length)];
    document.body.appendChild(r);
    r.addEventListener("animationend", () => r.remove());
  }

  function spawnRibbonsBurst() {
    ribbonInterval = setInterval(() => {
      for (let i = 0; i < 4; i++) setTimeout(createRibbon, i * 90);
    }, 220);
    ribbonStopTimer = setTimeout(() => clearInterval(ribbonInterval), 3400);
  }

  function stopRibbons() {
    clearInterval(ribbonInterval);
    clearTimeout(ribbonStopTimer);
    document.querySelectorAll(".ribbon").forEach((r) => r.remove());
  }

  const finalFxCanvas = document.getElementById("final-fx-canvas");
  const galleryContainer = document.getElementById("gallery-container");
  const galleryEl = document.getElementById("gallery");
  const galleryDotsEl = document.getElementById("gallery-dots");
  const galPrevBtn = document.getElementById("gal-prev");
  const galNextBtn = document.getElementById("gal-next");
  const replayAllBtn = document.getElementById("replayAllBtn");
  let dotNodes = [];

  const CARDS_DATA = [
    {
      image: "assets/gallery/card1.jpg",
      alt: "TanjiNoor in pastel mint with an uplifting smile",
      anim: "flip",
      title: "Little Steps, Big Dreams",
      wish: "Every little step you take with that soft heart and big plans leads somewhere extraordinary. Happy December 2nd belated birthday, Noor—here is to infinite miles of wonder ahead!",
    },
    {
      image: "assets/gallery/card2.jpg",
      alt: "TanjiNoor in golden sunlight wearing a deep plum saree",
      anim: "iris",
      title: "Golden Hour Grace",
      wish: "Even the golden hour borrows a little glow when it finds your smile, Noori. Wishing you a year drenched in warm sunlight, proud moments, and every beautiful thing your kind heart deserves.",
    },
    {
      image: "assets/gallery/card3.jpg",
      alt: "TanjiNoor backlit by evening light with pearls and a soft smile",
      anim: "curtain",
      title: "Stardust & Soft Smiles",
      wish: "Some people shine loudest in the quiet moments—your calm grace and genuine kindness leave constellations wherever you go. May every dream waiting in your heart find its way to you this year.",
    },
    {
      image: "assets/gallery/card4.jpg",
      alt: "TanjiNoor in a white and crimson outfit with a braided hair look",
      anim: "rise",
      title: "Endless Radiance",
      wish: "To My Light—may you always walk gently through storms and effortlessly into joy. Thank you for being such a rare, irreplaceable presence in this universe. Keep shining just as you are.",
    },
    {
      image: "assets/gallery/card5.jpg",
      alt: "TanjiNoor smiling in a bright blue hijab with a white flower",
      anim: "unfold",
      title: "Bloom In Every Season",
      wish: "Happy belated birthday, Noor! Like that little white blossom against deep blue, your warmth softens every ordinary day around you. May this new year bring you gentle mornings, bright laughter, and quiet peace.",
    },
  ];

  let finalFxRaf = null;
  const finalDust = [];

  function spawnFinalBurst(count = 64) {
    if (!finalFxCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    finalFxCanvas.width = window.innerWidth * dpr;
    finalFxCanvas.height = window.innerHeight * dpr;
    const fctx = finalFxCanvas.getContext("2d");
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.48;
    const colors = ["#ffd99c", "#ff9ec6", "#9ec8ff", "#fff5fb"];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 230;
      finalDust.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 1.5 + Math.random() * 2.8,
        color: colors[i % colors.length],
        born: performance.now(),
        life: 1100 + Math.random() * 900,
      });
    }
    if (!finalFxRaf) {
      let last = performance.now();
      const tickDust = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        fctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (let i = finalDust.length - 1; i >= 0; i--) {
          const p = finalDust[i];
          const age = now - p.born;
          if (age >= p.life) { finalDust.splice(i, 1); continue; }
          p.vy += 45 * dt;
          p.vx *= Math.pow(0.28, dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          fctx.globalAlpha = 1 - age / p.life;
          fctx.fillStyle = p.color;
          fctx.beginPath();
          fctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          fctx.fill();
        }
        fctx.globalAlpha = 1;
        if (finalDust.length) finalFxRaf = requestAnimationFrame(tickDust);
        else finalFxRaf = null;
      };
      finalFxRaf = requestAnimationFrame(tickDust);
    }
  }

  const totalCards = CARDS_DATA.length;
  const angleStep = 360 / totalCards;
  let activeIdx = 0;
  let currentAngle = 0;
  let galleryBuilt = false;
  let galleryDragging = false;
  let dragStartX = 0;
  let dragStartAngle = 0;
  let dragMoved = false;
  let wheelCooldown = false;
  let cardNodes = [];

  function getGalleryRadius() {
    if (window.innerWidth <= 480) return 210;
    if (window.innerWidth <= 768) return 275;
    return 370;
  }

  function closeUnfocusedCards() {
    cardNodes.forEach((card, idx) => {
      if (idx !== activeIdx) card.classList.remove("is-open");
    });
  }

  function updateGalleryTransform() {
    if (!galleryEl || !cardNodes.length) return;
    const radius = getGalleryRadius();
    const normCenter = ((-Math.round(currentAngle / angleStep)) % totalCards + totalCards) % totalCards;
    if (!galleryDragging) activeIdx = normCenter;

    cardNodes.forEach((card, i) => {
      const cardAngle = currentAngle + i * angleStep;
      const rad = (cardAngle * Math.PI) / 180;
      const x = Math.sin(rad) * radius;
      const z = Math.cos(rad) * radius - radius;
      const rotateY = -cardAngle;
      const isActive = i === activeIdx;
      const scale = isActive ? 1.03 : 0.88;

      card.style.transform = `translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) rotateY(${rotateY.toFixed(1)}deg) scale(${scale})`;
      card.style.zIndex = String(Math.round(500 + z));
      card.style.opacity = z < -radius * 1.45 ? "0.42" : isActive ? "1" : "0.78";
      card.classList.toggle("active", isActive);
    });

    dotNodes.forEach((dot, i) => {
      dot.setAttribute("aria-selected", i === activeIdx ? "true" : "false");
    });

    closeUnfocusedCards();
  }

  function snapToCard(index) {
    const normalized = ((index % totalCards) + totalCards) % totalCards;
    const targetMod = -normalized * angleStep;
    const diff = ((targetMod - currentAngle + 540) % 360) - 180;
    currentAngle += diff;
    activeIdx = normalized;
    closeUnfocusedCards();
    updateGalleryTransform();
  }

  function toggleCardWish(index) {
    const card = cardNodes[index];
    if (!card) return;
    if (index !== activeIdx) {
      snapToCard(index);
      return;
    }
    const willOpen = !card.classList.contains("is-open");
    card.classList.toggle("is-open", willOpen);
    if (willOpen) spawnFinalBurst(48);
  }

  function buildGalleryCards() {
    if (!galleryEl || galleryBuilt) return;
    galleryBuilt = true;
    galleryEl.innerHTML = "";
    cardNodes = CARDS_DATA.map((item, idx) => {
      const card = document.createElement("div");
      card.className = "card";
      card.dataset.anim = item.anim;
      card.dataset.index = String(idx);
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Birthday card ${idx + 1}: ${item.title}`);

      const photoLayer = document.createElement("div");
      photoLayer.className = "card-photo-layer";
      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.alt;
      img.draggable = false;
      const badge = document.createElement("span");
      badge.className = "card-tap-badge";
      badge.textContent = "Tap to open wish ✦";
      photoLayer.append(img, badge);

      const numBadge = document.createElement("span");
      numBadge.className = "card-number";
      numBadge.textContent = `${idx + 1} / ${totalCards}`;

      const wishLayer = document.createElement("div");
      wishLayer.className = "card-wish-layer";
      const thumbWrap = document.createElement("div");
      thumbWrap.className = "card-wish-thumb";
      const thumbImg = document.createElement("img");
      thumbImg.src = item.image;
      thumbImg.alt = item.alt;
      thumbImg.draggable = false;
      thumbWrap.appendChild(thumbImg);

      const wishTitle = document.createElement("h3");
      wishTitle.className = "card-wish-title";
      wishTitle.textContent = item.title;

      const wishText = document.createElement("p");
      wishText.className = "card-wish-text";
      wishText.textContent = item.wish;

      const closeHint = document.createElement("span");
      closeHint.className = "card-wish-close";
      closeHint.textContent = "Tap again to view photo";

      wishLayer.append(thumbWrap, wishTitle, wishText, closeHint);

      card.appendChild(photoLayer);
      if (item.anim === "curtain") {
        const leftCurtain = document.createElement("div");
        leftCurtain.className = "curtain-left";
        const rightCurtain = document.createElement("div");
        rightCurtain.className = "curtain-right";
        card.append(leftCurtain, rightCurtain);
      }
      card.append(numBadge, wishLayer);

      card.addEventListener("click", () => {
        if (dragMoved) return;
        toggleCardWish(idx);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleCardWish(idx);
        }
      });

      galleryEl.appendChild(card);
      return card;
    });

    if (galleryDotsEl) {
      galleryDotsEl.innerHTML = "";
      dotNodes = CARDS_DATA.map((item, idx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "gallery-dot";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", `View card ${idx + 1}: ${item.title}`);
        dot.setAttribute("aria-selected", idx === 0 ? "true" : "false");
        dot.addEventListener("click", () => snapToCard(idx));
        galleryDotsEl.appendChild(dot);
        return dot;
      });
    }

    if (stageFinal) {
      stageFinal.addEventListener("keydown", (e) => {
        if (stageFinal.hidden) return;
        if (e.key === "ArrowLeft") snapToCard(activeIdx - 1);
        else if (e.key === "ArrowRight") snapToCard(activeIdx + 1);
      });
    }

    if (galPrevBtn) {
      galPrevBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        snapToCard(activeIdx - 1);
      });
    }
    if (galNextBtn) {
      galNextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        snapToCard(activeIdx + 1);
      });
    }

    if (galleryContainer) {
      galleryContainer.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".nav-button")) return;
        galleryDragging = true;
        dragMoved = false;
        dragStartX = e.clientX;
        dragStartAngle = currentAngle;
      });

      window.addEventListener("pointermove", (e) => {
        if (!galleryDragging) return;
        const dx = e.clientX - dragStartX;
        if (!dragMoved && Math.abs(dx) > 8) {
          dragMoved = true;
          galleryEl.style.transition = "none";
          cardNodes.forEach((c) => { c.style.transition = "none"; });
        }
        if (!dragMoved) return;
        currentAngle = dragStartAngle + dx * 0.35;
        updateGalleryTransform();
      });

      const endDrag = () => {
        if (!galleryDragging) return;
        galleryDragging = false;
        if (dragMoved) {
          galleryEl.style.transition = "";
          cardNodes.forEach((c) => { c.style.transition = ""; });
          const nearest = ((-Math.round(currentAngle / angleStep)) % totalCards + totalCards) % totalCards;
          snapToCard(nearest);
          setTimeout(() => { dragMoved = false; }, 50);
        }
      };
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);

      galleryContainer.addEventListener("wheel", (e) => {
        if (!stageFinal || stageFinal.hidden) return;
        e.preventDefault();
        if (wheelCooldown) return;
        wheelCooldown = true;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        snapToCard(activeIdx + (delta > 0 ? 1 : -1));
        setTimeout(() => { wheelCooldown = false; }, 320);
      }, { passive: false });
    }

    window.addEventListener("resize", () => {
      if (stageFinal && !stageFinal.hidden) {
        updateGalleryTransform();
      }
    });
  }

  function resetGalleryToStart() {
    buildGalleryCards();
    activeIdx = 0;
    currentAngle = 0;
    cardNodes.forEach((c) => c.classList.remove("is-open"));
    updateGalleryTransform();
  }

  const toFinalBtn = document.getElementById("toFinalBtn");
  if (toFinalBtn) {
    toFinalBtn.addEventListener("click", () => {
      stopRibbons();
      if (window.CakeScene) window.CakeScene.stop();
      warpToStage("moonlit-sky", "MOONLIT SANCTUARY", stageFinal, () => {
        resetGalleryToStart();
        spawnFinalBurst(54);
      });
    });
  }

  if (replayAllBtn) {
    replayAllBtn.addEventListener("click", () => {
      stopFireworks();
      stopRibbons();
      if (window.CakeScene) window.CakeScene.stop();
      if (window.SpaceBackdrop) window.SpaceBackdrop.setScene("earth-orbit", false);
      setHud("SECTOR: EARTH ORBIT", false);

      wrongTries = 0;
      introOpened = false;
      if (riddleInput) riddleInput.value = "";
      if (riddleFeedback) riddleFeedback.textContent = "";
      if (hintBtn) hintBtn.hidden = true;
      if (hintText) hintText.hidden = true;
      if (initialMessage) { initialMessage.classList.remove("hidden-msg"); initialMessage.style.opacity = "1"; }
      if (secondMessage) secondMessage.classList.add("hidden-msg");
      if (enterButton) enterButton.classList.remove("visible");
      if (gifContainer) gifContainer.classList.remove("visible");
      if (romanticMessage) romanticMessage.classList.remove("visible");
      if (toCakeBtn) toCakeBtn.classList.remove("show");
      if (toFinalBtn) toFinalBtn.classList.remove("show");
      resetGalleryToStart();
      stageLights.classList.remove("fade-out");
      showStage(stageLights);
    });
  }
})();
