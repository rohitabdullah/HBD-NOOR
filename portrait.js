// Settings for Noor's portrait. All positions are fractions of assets/noor-portrait.png:
// x: 0 = left edge, 1 = right edge   y: 0 = top, 1 = bottom.
//
// Press D on desktop (or use the debug toggle) to inspect these shapes over the photo.
window.PORTRAIT_SETTINGS = {
  // Eye centres and sizes, calibrated to Noor's irises for blinking & cursor/tap gaze.
  eyes: [
    { x: 0.494, y: 0.379, w: 0.098, h: 0.036 },
    { x: 0.713, y: 0.413, w: 0.098, h: 0.036 }
  ],
  // Face oval (centre and half-size). Dark areas outside it are treated as noir-silky hair.
  face: { x: 0.565, y: 0.440, w: 0.225, h: 0.235 },
  // Gentle breeze blowing hair strands softly right and slightly upward.
  wind: { x: 1, y: -0.15 },
  // Draped pastel mint outfit polygons so her shoulders breathe gently instead of blowing like hair.
  body: [
    [[0.0, 0.58], [0.27, 0.58], [0.35, 0.65], [0.68, 0.65], [0.80, 0.62], [1.0, 0.65], [1.0, 1.0], [0.0, 1.0]]
  ],
  hand: [],
  fingers: []
};

window.PORTRAIT_SRC = window.PORTRAIT_SRC || "assets/noor-portrait.png";
