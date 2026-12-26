// SignBridge cartoon hands.
//
// Nour's hands come from a small library of handshape presets — a flat palm, a
// fist, a pointing index, C, L, V, a thumb up — instead of being built joint by
// joint from a sign's angles. The landmarks a sign produces are only measured to
// choose the closest preset; the drawing itself is fixed, rounded geometry: pill
// fingers, a soft palm, a darker skin outline. That is what keeps a hand readable
// at the size this panel shows it.
//
// A preset can also be seen edge-on (`edge`): the palm turned sideways, towards
// her body, so we see the side of the hand instead of its face. That is how a
// hand hangs when she is not signing.

const DEG = Math.PI / 180;

const SKIN = "#e0ad84";
const OUTLINE = "#a4714e";
const CREASE = "#b8825b";
const TRIM = "#7fe3d2";

// fingers: thumb, index, middle, ring, pinky — 1 is straight, 0 is folded.
// palmFront: 1 when the palm faces the viewer, 0 when the back of the hand does.
// edge: 1 when the hand is turned sideways, so only its side is seen.
export const HAND_SHAPES = {
  rest: { fingers: [0.40, 0.34, 0.34, 0.34, 0.34], spread: 0.55, thumbAngle: -40, palmFront: 1, edge: 0 },
  // Not signing: a soft, closed hand hanging at her side, palm turned in towards
  // her body — we see the edge of the hand, not an open palm waiting for a sign.
  relaxed: { fingers: [0.45, 0.60, 0.62, 0.60, 0.55], spread: 0.30, thumbAngle: -44, palmFront: 0, edge: 1 },
  flat: { fingers: [0.85, 1.00, 1.00, 1.00, 1.00], spread: 0.90, thumbAngle: -58, palmFront: 1, edge: 0 },
  fist: { fingers: [0.15, 0.00, 0.00, 0.00, 0.00], spread: 0.10, thumbAngle: -26, palmFront: 1, edge: 0 },
  point: { fingers: [0.30, 1.00, 0.05, 0.05, 0.05], spread: 0.15, thumbAngle: -32, palmFront: 0, edge: 0 },
  cshape: { fingers: [0.60, 0.50, 0.50, 0.50, 0.50], spread: 0.60, thumbAngle: -48, palmFront: 1, edge: 0 },
  lshape: { fingers: [1.00, 1.00, 0.05, 0.05, 0.05], spread: 0.20, thumbAngle: -74, palmFront: 0, edge: 0 },
  v: { fingers: [0.20, 1.00, 1.00, 0.05, 0.05], spread: 0.70, thumbAngle: -28, palmFront: 0, edge: 0 },
  thumbsup: { fingers: [1.00, 0.05, 0.05, 0.05, 0.05], spread: 0.10, thumbAngle: -10, palmFront: 1, edge: 0 },
  pinch: { fingers: [0.55, 0.62, 0.62, 0.62, 0.62], spread: 0.35, thumbAngle: -44, palmFront: 1, edge: 0 },
};

// Where each of the four fingers starts on the palm, how long it is and how far
// it fans out. One table, so every handshape is drawn the same way.
const FINGERS = [
  { x: -0.31, length: 0.78, width: 0.255, fan: -13 },
  { x: -0.10, length: 0.86, width: 0.265, fan: -4 },
  { x: 0.11, length: 0.80, width: 0.250, fan: 5 },
  { x: 0.31, length: 0.64, width: 0.225, fan: 15 },
];

const KNUCKLE_Y = -0.84;
const OUTLINE_WIDTH = 0.075;

// MediaPipe order: wrist 0 · thumb 1-4 · index 5-8 · middle 9-12 · ring 13-16 · pinky 17-20
const CHAINS = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
];

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function pill(context, from, to, width, color) {
  context.beginPath();
  context.moveTo(from[0], from[1]);
  context.lineTo(to[0], to[1]);
  context.lineWidth = width;
  context.lineCap = "round";
  context.strokeStyle = color;
  context.stroke();
}

/** How bent a finger is, read from the turn at its three joints: 1 straight, 0 folded. */
function extensionOf(points) {
  let turn = 0;
  for (let index = 1; index < points.length - 1; index += 1) {
    const a = Math.atan2(points[index][1] - points[index - 1][1], points[index][0] - points[index - 1][0]);
    const b = Math.atan2(points[index + 1][1] - points[index][1], points[index + 1][0] - points[index][0]);
    let delta = Math.abs(b - a);
    if (delta > Math.PI) delta = Math.PI * 2 - delta;
    turn += delta;
  }
  return Math.max(0, Math.min(1, 1 - turn / (170 * DEG)));
}

/** A sign's 21 landmarks -> the finger and spread values a preset is chosen from. */
export function measureHand(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) return null;

  const fingers = CHAINS.map((chain) => extensionOf(chain.map((index) => landmarks[index])));

  // How far the fingers fan: the gap between the index and pinky tips, measured
  // against the width of the palm, so a closed hand reads as closed.
  const palmWidth = Math.hypot(landmarks[17][0] - landmarks[5][0], landmarks[17][1] - landmarks[5][1]) || 1;
  const tipGap = Math.hypot(landmarks[20][0] - landmarks[8][0], landmarks[20][1] - landmarks[8][1]);
  const spread = Math.max(0, Math.min(1, (tipGap / palmWidth - 0.95) / 0.95));

  return { fingers, spread };
}

/** The closest handshape in the library — a swap, never new geometry. */
export function resolveShape(measured) {
  if (!measured) return HAND_SHAPES.rest;

  let best = HAND_SHAPES.rest;
  let bestScore = Infinity;

  for (const shape of Object.values(HAND_SHAPES)) {
    // The resting hand is not a sign: it is never chosen to read one.
    if (shape === HAND_SHAPES.relaxed) continue;

    let score = 0;
    for (let index = 0; index < 5; index += 1) {
      const delta = shape.fingers[index] - measured.fingers[index];
      score += delta * delta;
    }
    const spreadDelta = shape.spread - measured.spread;
    score += spreadDelta * spreadDelta * 0.4;

    if (score < bestScore) {
      bestScore = score;
      best = shape;
    }
  }

  return best;
}

/** Halfway between two handshapes, so a swap reads as the hand folding, not cutting. */
export function blendShape(from, to, t) {
  if (!from) return to;
  if (!to || t <= 0) return from;
  return {
    fingers: to.fingers.map((value, index) => from.fingers[index] + (value - from.fingers[index]) * t),
    spread: from.spread + (to.spread - from.spread) * t,
    thumbAngle: from.thumbAngle + (to.thumbAngle - from.thumbAngle) * t,
    palmFront: from.palmFront + (to.palmFront - from.palmFront) * t,
    edge: (from.edge || 0) + ((to.edge || 0) - (from.edge || 0)) * t,
  };
}

/**
 * One hand, drawn in its own units: the wrist sits at (0, 0), the palm is one
 * unit wide and the fingers grow upwards. `flip` mirrors it so the thumb always
 * points towards the middle of her body.
 */
export function drawCartoonHand(context, shape, { x, y, scale, flip = false, rotation = 0 }) {
  const [thumbExt, ...fingers] = shape.fingers;
  const edge = Math.max(0, Math.min(1, shape.edge || 0));
  // Turned sideways the hand narrows to its edge: the palm and fingers are drawn
  // in a squeezed column, while the sleeve around the wrist keeps its width.
  const narrow = 1 - 0.55 * edge;

  context.save();
  context.translate(x, y);
  // The wrist is the pivot: a resting hand turns down around it without ever
  // leaving the sleeve.
  context.rotate(rotation * DEG);
  context.scale(flip ? -scale : scale, scale);
  context.lineCap = "round";
  context.lineJoin = "round";

  // A short skin wrist first, so the hand grows out of the sleeve.
  const stub = 0.60 * (1 - 0.3 * edge);
  roundRect(context, -stub / 2, -0.08, stub, 0.30, 0.14);
  context.fillStyle = SKIN;
  context.fill();

  context.save();
  context.scale(narrow, 1);

  // The palm: a soft rounded shape, never a box.
  context.beginPath();
  context.moveTo(-0.50, -0.52);
  context.quadraticCurveTo(-0.52, -0.88, -0.26, -0.94);
  context.quadraticCurveTo(0, -0.99, 0.26, -0.94);
  context.quadraticCurveTo(0.52, -0.88, 0.50, -0.52);
  context.quadraticCurveTo(0.48, -0.06, 0.24, 0.02);
  context.quadraticCurveTo(0, 0.08, -0.24, 0.02);
  context.quadraticCurveTo(-0.48, -0.06, -0.50, -0.52);
  context.closePath();
  context.fillStyle = SKIN;
  context.fill();
  context.strokeStyle = OUTLINE;
  context.lineWidth = 0.06;
  context.stroke();

  // The fingers. Outline pass first, then skin, so no finger's edge cuts another.
  const drawn = FINGERS.map((spec, index) => {
    const extension = fingers[index];
    const angle = spec.fan * shape.spread * DEG;
    const length = spec.length * (0.16 + 0.84 * extension);
    return {
      from: [spec.x, KNUCKLE_Y],
      to: [spec.x + Math.sin(angle) * length, KNUCKLE_Y - Math.cos(angle) * length],
      width: spec.width * (0.9 + 0.1 * extension),
    };
  });

  const thumbAngle = shape.thumbAngle * DEG;
  const thumbLength = 0.60 * (0.34 + 0.66 * thumbExt);
  const thumb = {
    from: [-0.40, -0.44],
    to: [-0.40 + Math.sin(thumbAngle) * thumbLength, -0.44 - Math.cos(thumbAngle) * thumbLength],
    width: 0.27,
  };

  const all = [...drawn, thumb];
  for (const finger of all) pill(context, finger.from, finger.to, finger.width + OUTLINE_WIDTH * 2, OUTLINE);
  for (const finger of all) pill(context, finger.from, finger.to, finger.width, SKIN);

  // Palm or back of the hand, told apart at a glance. Seen edge-on there is no
  // palm to draw, so the creases fade out with it.
  context.strokeStyle = CREASE;
  context.lineWidth = 0.05;
  context.lineCap = "round";

  if (shape.palmFront > 0.02 && edge < 0.98) {
    context.globalAlpha = 0.5 * shape.palmFront * (1 - edge);
    context.beginPath();
    context.moveTo(-0.30, -0.40);
    context.quadraticCurveTo(-0.04, -0.18, 0.20, -0.28);
    context.stroke();
    context.beginPath();
    context.moveTo(-0.22, -0.56);
    context.quadraticCurveTo(0.00, -0.48, 0.22, -0.52);
    context.stroke();
  }

  context.globalAlpha = 1;
  context.restore();

  // The hoodie cuff over the wrist: the hand is attached, not floating.
  roundRect(context, -0.38, -0.04, 0.76, 0.24, 0.11);
  context.fillStyle = TRIM;
  context.fill();

  context.restore();
}