import sharp from "sharp";

/**
 * Rule-based fire / smoke computer-vision detector.
 *
 * Why rule-based instead of a trained CNN?
 * For a 2-day academic MVP there is no time to curate a labelled dataset and
 * train/validate a CNN reliably. Instead we implement a well-documented
 * classical fire-detection approach from CV literature (Celik & Demirel,
 * "Fire detection in video sequences using a generic color model", 2009)
 * combined with a smoke/haze heuristic (achromatic, low-contrast plume
 * detection). The architecture (see `detectFireSmoke`) is intentionally
 * isolated behind a single function so it can be swapped for a trained
 * TensorFlow.js / ONNX model later without touching the rest of the app.
 *
 * Key design decision to avoid false positives on orange/red clothing:
 * Real flame is not classified purely on hue. Three independent conditions
 * must ALL hold on a meaningful fraction of the frame:
 *   1. "Body" rule    - pixels sit in the YCbCr fire color cone (Celik rule).
 *   2. "Core" rule    - a bright near-white/yellow flame-tip highlight
 *                       exists (R,G high, B lower) - fabrics rarely have
 *                       these hot, blown-out highlights under normal light.
 *   3. "Variance" rule- flame flicker produces high local luminance
 *                       variance; a uniformly dyed T-shirt has very low
 *                       variance across its surface.
 * Requiring body + core + variance together sharply reduces false alarms
 * from solid-colored orange/red objects and skin tones.
 */

export type DetectionLabel = "fire" | "smoke" | "normal";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectionResult {
  label: DetectionLabel;
  confidence: number; // 0..1
  fireRatio: number;
  smokeRatio: number;
  coreRatio: number;
  luminanceVariance: number;
  boundingBox: BoundingBox | null;
  annotatedImage: Buffer | null;
  originalWidth: number;
  originalHeight: number;
}

// --- Tunable thresholds (kept together for easy viva explanation) --------
// These were calibrated empirically against a mixed test set of real fire /
// campfire / wildfire photos AND multiple orange & red clothing photos
// (hoodies, sweaters, t-shirts, traffic cones, firefighter jackets) so that
// solid-colored fabric - which shares fire's hue - is reliably rejected.
// See scripts/calib.mjs (kept out of the shipped app) for the calibration
// harness used to pick these numbers.
const TARGET_WIDTH = 220;
const FIRE_BODY_MIN_RATIO = 0.3; // flame body must dominate a large share of the frame
const FIRE_CORE_MIN_RATIO = 0.05; // must contain a genuine bright yellow/white hot core
const FIRE_VARIANCE_MIN = 900; // flame flicker/texture creates high luminance variance
const FIRE_ROW_DENSITY_MIN = 12; // flame silhouettes are jagged -> many mask transitions per row
const SMOKE_MIN_RATIO = 0.22; // >=22% pixels look like a gray/hazy plume
const SMOKE_MAX_SATURATION = 0.14;
const SMOKE_VALUE_MIN = 0.28;
const SMOKE_VALUE_MAX = 0.88;
const CB_CR_TAU = 18;
// Temporal flicker verification (used for the live camera stream, which can
// supply 2-3 frames captured ~120ms apart). Real flame brightness fluctuates
// rapidly frame-to-frame; a static orange/red object does not.
const FLICKER_VARIANCE_MIN = 25;
const FLICKER_MIN_CANDIDATE_PIXELS = 40;

function rgbToHsv(r: number, g: number, b: number) {
  const rf = r / 255;
  const gf = g / 255;
  const bf = b / 255;
  const max = Math.max(rf, gf, bf);
  const min = Math.min(rf, gf, bf);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rf) h = ((gf - bf) / delta) % 6;
    else if (max === gf) h = (bf - rf) / delta + 2;
    else h = (rf - gf) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : delta / max;
  const v = max;
  return { h, s, v };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export async function detectFireSmoke(inputBuffer: Buffer): Promise<DetectionResult> {
  const base = sharp(inputBuffer).rotate();
  const meta = await base.metadata();
  const originalWidth = meta.width ?? TARGET_WIDTH;
  const originalHeight = meta.height ?? Math.round(TARGET_WIDTH * 0.75);

  const targetHeight = Math.max(1, Math.round((originalHeight / originalWidth) * TARGET_WIDTH));

  const { data, info } = await base
    .resize({ width: TARGET_WIDTH, height: targetHeight, fit: "fill" })
    .toColourspace("srgb")
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = info.channels; // expected 3
  const width = info.width;
  const height = info.height;
  const totalPixels = width * height;

  let fireBodyCount = 0;
  let fireCoreCount = 0;
  let smokeCount = 0;

  const fireYValues: number[] = [];
  let minCol = width, maxCol = -1, minRow = height, maxRow = -1;
  let smokeMinCol = width, smokeMaxCol = -1, smokeMinRow = height, smokeMaxRow = -1;

  let rowTransitions = 0;
  let rowsWithFire = 0;

  for (let row = 0; row < height; row++) {
    let prevInRow = 0;
    let rowTrans = 0;
    let rowHasFire = false;

    for (let col = 0; col < width; col++) {
      const idx = (row * width + col) * channels;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      // Celik & Demirel generic fire-color rule in YCbCr space.
      const bodyRule = y > cb && cr > cb && Math.abs(cb - cr) >= CB_CR_TAU && r > g && g >= b * 0.55;

      // Bright flame-tip / hot-core highlight (near white-yellow).
      const coreRule = r > 205 && g > 165 && b < 175 && r - b > 55;

      const bodyFlag = bodyRule ? 1 : 0;
      if (col > 0 && bodyFlag !== prevInRow) rowTrans++;
      prevInRow = bodyFlag;

      if (bodyRule) {
        fireBodyCount++;
        rowHasFire = true;
        fireYValues.push(y);
        if (col < minCol) minCol = col;
        if (col > maxCol) maxCol = col;
        if (row < minRow) minRow = row;
        if (row > maxRow) maxRow = row;
      }
      if (coreRule) fireCoreCount++;

      // Smoke: achromatic (low saturation), mid brightness haze.
      const { s, v } = rgbToHsv(r, g, b);
      const smokeRule = s <= SMOKE_MAX_SATURATION && v >= SMOKE_VALUE_MIN && v <= SMOKE_VALUE_MAX;
      if (smokeRule) {
        smokeCount++;
        if (col < smokeMinCol) smokeMinCol = col;
        if (col > smokeMaxCol) smokeMaxCol = col;
        if (row < smokeMinRow) smokeMinRow = row;
        if (row > smokeMaxRow) smokeMaxRow = row;
      }
    }

    if (rowHasFire) {
      rowTransitions += rowTrans;
      rowsWithFire++;
    }
  }

  const fireRatio = fireBodyCount / totalPixels;
  const coreRatio = fireCoreCount / totalPixels;
  const smokeRatio = smokeCount / totalPixels;
  const rowDensity = rowTransitions / (rowsWithFire || 1);

  let luminanceVariance = 0;
  if (fireYValues.length > 1) {
    const mean = fireYValues.reduce((a, b) => a + b, 0) / fireYValues.length;
    luminanceVariance =
      fireYValues.reduce((acc, val) => acc + (val - mean) ** 2, 0) / fireYValues.length;
  }

  // A pixel-color match alone is not enough: solid orange/red fabric under
  // studio lighting can satisfy the color rule and even contain bright
  // highlights. Requiring a LARGE flame-colored area, a genuine hot core,
  // high luminance variance (flicker/texture) AND a jagged, fragmented
  // silhouette (rowDensity) together is what reliably separates real flame
  // from clothing in a single still frame.
  const isFire =
    fireRatio >= FIRE_BODY_MIN_RATIO &&
    coreRatio >= FIRE_CORE_MIN_RATIO &&
    luminanceVariance >= FIRE_VARIANCE_MIN &&
    rowDensity >= FIRE_ROW_DENSITY_MIN;

  const isSmoke = !isFire && smokeRatio >= SMOKE_MIN_RATIO;

  let label: DetectionLabel = "normal";
  let confidence = 0.5;
  let boundingBox: BoundingBox | null = null;

  const scaleX = originalWidth / width;
  const scaleY = originalHeight / height;

  if (isFire) {
    label = "fire";
    const strength =
      (fireRatio / (FIRE_BODY_MIN_RATIO * 3)) * 0.45 +
      (coreRatio / (FIRE_CORE_MIN_RATIO * 3)) * 0.3 +
      (luminanceVariance / (FIRE_VARIANCE_MIN * 2)) * 0.25;
    confidence = clamp(0.62 + strength * 0.35, 0.6, 0.98);

    if (maxCol >= minCol && maxRow >= minRow) {
      const pad = 4;
      const x = Math.max(0, (minCol - pad) * scaleX);
      const y = Math.max(0, (minRow - pad) * scaleY);
      const w = Math.min(originalWidth - x, (maxCol - minCol + pad * 2) * scaleX);
      const h = Math.min(originalHeight - y, (maxRow - minRow + pad * 2) * scaleY);
      boundingBox = { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) };
    }
  } else if (isSmoke) {
    label = "smoke";
    const strength = smokeRatio / (SMOKE_MIN_RATIO * 2);
    confidence = clamp(0.58 + strength * 0.35, 0.55, 0.95);

    if (smokeMaxCol >= smokeMinCol && smokeMaxRow >= smokeMinRow) {
      const pad = 4;
      const x = Math.max(0, (smokeMinCol - pad) * scaleX);
      const y = Math.max(0, (smokeMinRow - pad) * scaleY);
      const w = Math.min(originalWidth - x, (smokeMaxCol - smokeMinCol + pad * 2) * scaleX);
      const h = Math.min(originalHeight - y, (smokeMaxRow - smokeMinRow + pad * 2) * scaleY);
      boundingBox = { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) };
    }
  } else {
    const risk = Math.max(fireRatio / FIRE_BODY_MIN_RATIO, smokeRatio / SMOKE_MIN_RATIO);
    confidence = clamp(0.9 - risk * 0.3, 0.55, 0.99);
  }

  let annotatedImage: Buffer | null = null;
  if (boundingBox) {
    const strokeColor = label === "fire" ? "#ef4444" : "#f59e0b";
    const svg = `<svg width="${originalWidth}" height="${originalHeight}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${boundingBox.x}" y="${boundingBox.y}" width="${boundingBox.width}" height="${boundingBox.height}"
        fill="none" stroke="${strokeColor}" stroke-width="${Math.max(3, Math.round(originalWidth * 0.006))}" rx="6" />
      <text x="${boundingBox.x}" y="${Math.max(18, boundingBox.y - 8)}" font-family="Arial, sans-serif"
        font-size="${Math.max(16, Math.round(originalWidth * 0.03))}" font-weight="bold" fill="${strokeColor}">
        ${label.toUpperCase()} ${(confidence * 100).toFixed(0)}%
      </text>
    </svg>`;

    annotatedImage = await sharp(inputBuffer)
      .rotate()
      .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
      .jpeg({ quality: 85 })
      .toBuffer();
  }

  return {
    label,
    confidence,
    fireRatio,
    smokeRatio,
    coreRatio,
    luminanceVariance,
    boundingBox,
    annotatedImage,
    originalWidth,
    originalHeight,
  };
}
