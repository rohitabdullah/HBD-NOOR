# For Noori — December 2 Cosmic Voyage

An interactive, spaceship-cockpit themed birthday surprise web experience built with vanilla HTML, CSS, and HTML5 Canvas. Designed mobile-first with full desktop and keyboard support, and engineered to work out-of-the-box both via local `file://` (double-clicking `index.html`) and static hosting such as GitHub Pages.

---

## Experience Flow

1. **Earth Orbit (`#stage-lights`)** — Starts in Earth orbit framed inside the spaceship viewport HUD. Tapping **Turn the lights on** begins playback of `Chopin.mp3`, zooms out from Earth, accelerates through lightspeed hyperdrive streaks, and arrives in **Fantasy Heavens**.
2. **Starlight ASCII Reveal & Riddle (`#stage-reveal`)** — Scattered star particles converge from all directions into a pure ASCII portrait of Noor, followed by a dark cosmic riddle prompt (*"What do I call you??"*, accepting `Noori` or `My Light` case-insensitively with a progressive hint).
3. **Planet Rosa — Rose Nebula (`#stage-intro`)** — A frosted-glass capsule floating above a ringed rose planet; tapping it reveals the celebration clip and unlocks the jump forward.
4. **Planet Aurora — Celebration Sky (`#stage-fireworks`)** — Automated heart fireworks, drifting petals, starlight, and a frosted editorial birthday wish panel with a button to advance to the cake.
5. **Planet Solis — Cake Orbit (`#stage-cake`)** — Smooth side-to-top camera orbit around a 3-tier buttercream birthday cake:
   - First tap (or `Enter`/`Space`): blows out the 5 lit candles with curling smoke wisps.
   - Second tap: animates the knife cutting through the tiers and slides out a layered slice.
6. **Moonlit Sanctuary (`#stage-final`)** — Beneath a radiant full Moon, browse a 5-card 3D circular gallery via touch swipe, arrow buttons, mouse wheel, pagination dots, or `ArrowLeft`/`ArrowRight` keys. Each card has its own portrait, wish, and opening animation (`flip`, `iris`, `curtain`, `rise`, `unfold`). Unfocused cards automatically close back to their photo whenever focus moves elsewhere.

---

## Project Structure

```text
├── index.html                 # App shell, cockpit HUD, stages, and accessible controls
├── style.css                  # Design tokens, cockpit bezel, responsive stage & 3D card animations
├── app.js                     # Voyage orchestration, audio toggle, riddle logic, Stage 1/2/4 controllers
├── space-bg.js                # Multi-scene cosmic canvas, procedural 3D planets, hyperdrive & Moon bloom
├── animated-ascii.js          # Starlight ASCII portrait convergence & vignette blending
├── cake-scene.js              # 3D-projected layered cake, candles, smoke wisps & knife slicing animation
├── portrait.js                # Portrait calibration fallback settings
├── Chopin.mp3                 # Continuous background music track
├── assets/
│   ├── noor-photo-data.js     # Base64-embedded portrait (CORS-safe for file:// canvas pixel reads)
│   ├── noor-portrait.png      # Source portrait image
│   ├── gif_1.gif              # Celebration animation for Stage 1
│   └── gallery/
│       └── card1.jpg..card5.jpg  # Gallery card photos for Stage 4
└── noReq/                     # Archived non-runtime files & drafts
```

---

## Running Locally or Deploying

### Open Locally
No build step or server is required—double-click [`index.html`](index.html) or open it in any modern browser.

### Serve Locally (Optional)
```bash
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.

### GitHub Pages
Push the repository root (excluding `noReq/` if desired) and enable GitHub Pages on the repository branch root (`/`).

---

## Customizing

- **Background Music:** Replace `Chopin.mp3` (or update `<audio id="bgm" src="...">` in [`index.html`](index.html)).
- **ASCII Reveal Portrait:** Update `assets/noor-portrait.png` and regenerate `assets/noor-photo-data.js` with `window.PORTRAIT_SRC = "data:image/...;base64,..."` so canvas ASCII sampling remains untainted under `file://`.
- **Stage 4 Cards & Wishes:** Replace `assets/gallery/card1.jpg`–`card5.jpg` and edit the `CARDS_DATA` array in [`app.js`](app.js).
- **Riddle Answer:** Adjust the accepted normalized strings in [`app.js`](app.js).

---

## Accessibility & Polish Notes

- Respects `prefers-reduced-motion: reduce` across CSS transitions and canvas animations.
- Full keyboard navigation (`Tab`, `Enter`/`Space`, and `ArrowLeft`/`ArrowRight` in the 3D gallery) with visible `:focus-visible` outlines.
- `>= 44×44px` touch targets, safe-area inset padding for notched phones, and zero horizontal scroll.
