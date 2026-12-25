// Nour, the signing hands of SignBridge.
//
// She is hands only: no body, no face. Every hand is placed finger by finger
// from 21 landmark points — never drawn by hand — so the same pose maths that
// feeds the classifier also performs the gesture. Each frame carries a motion
// (in design pixels) so signs travel instead of holding still.
//
// The look is warm, soft-edged skin rather than a flat outline: shading does the
// work, so the hands read as a person's hands and not as clip art.

const SKIN_LIGHT = "#ffe6d2";
const SKIN_MID = "#f7c9a7";
const SKIN_DEEP = "#e0a181";
const SKIN_LINE = "rgba(150, 88, 64, 0.5)";

const DESIGN_W = 360;
const DESIGN_H = 300;

// Hands are the whole picture, so they get the room: bigger hands and amplified
// travel are what make a gesture readable at the size this panel is shown.
const HAND_SCALE = 122;
const RIGHT_HAND = { x: 112, y: 206 };
const LEFT_HAND = { x: 248, y: 206 };
const MOTION_X = 2.4;
const MOTION_Y = 2.0;
const MOTION_SCALE = 1.8;

// The stroke widths below are authored for a hand this size.
const BASE_HAND_SCALE = 80;

const FINGERS = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
];

// Widths along one finger: knuckle, middle joint, tip.
const WIDTHS = { 1: [15, 13, 11], 5: [14, 12.5, 10.5], 9: [14, 12.5, 10.5], 13: [13, 11.5, 9.5], 17: [12, 10.5, 8.5] };

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y + width, x, y, radius);
  context.closePath();
}

// Light comes from above left, so every hand is shaded the same way.
function skinGradient(context, points) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [px, py] of points) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const gradient = context.createLinearGradient(minX, minY, maxX, maxY);
  gradient.addColorStop(0, SKIN_LIGHT);
  gradient.addColorStop(0.5, SKIN_MID);
  gradient.addColorStop(1, SKIN_DEEP);
  return gradient;
}

// A closed curve through the points' midpoints: a palm is rounded, never a polygon.
function smoothPath(context, points) {
  const total = points.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(points[total - 1], points[0]);
  context.beginPath();
  context.moveTo(start[0], start[1]);
  for (let index = 0; index < total; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % total];
    const end = mid(current, next);
    context.quadraticCurveTo(current[0], current[1], end[0], end[1]);
  }
  context.closePath();
}

// Soft shadow under each hand, so it sits on the stage instead of floating.
function drawContactShadow(context, x, y, scale) {
  const shadow = context.createRadialGradient(x, y + scale * 0.34, 2, x, y + scale * 0.34, scale * 0.44);
  shadow.addColorStop(0, "rgba(20, 8, 30, 0.4)");
  shadow.addColorStop(1, "rgba(20, 8, 30, 0)");
  context.save();
  context.beginPath();
  context.ellipse(x, y + scale * 0.34, scale * 0.44, scale * 0.16, 0, 0, Math.PI * 2);
  context.fillStyle = shadow;
  context.fill();
  context.restore();
}

function strokeChain(context, points, indices, widths, factor, gradient) {
  for (let step = 0; step < indices.length - 1; step += 1) {
    const [x1, y1] = points[indices[step]];
    const [x2, y2] = points[indices[step + 1]];
    const width = (widths[step] || widths[widths.length - 1]) * factor;

    // A whisper of shade between two fingers, not a drawn outline.
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = "rgba(160, 96, 70, 0.28)";
    context.lineWidth = width + 3 * factor;
    context.stroke();

    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = gradient;
    context.lineWidth = width;
    context.stroke();
  }
}

// A short forearm below the wrist: it stops the hand from floating, without
// bringing an arm or a body back into the picture.
function drawForearm(context, points, scale, factor, gradient) {
  const [wx, wy] = points[0];
  const [mx, my] = points[9];
  let dx = wx - mx;
  let dy = wy - my;
  const length = Math.hypot(dx, dy) || 1;
  dx /= length;
  dy /= length;

  const ex = wx + dx * scale * 0.36;
  const ey = wy + dy * scale * 0.36;
  const width = 0.36 * scale;

  context.beginPath();
  context.moveTo(wx, wy);
  context.lineTo(ex, ey);
  context.strokeStyle = "rgba(160, 96, 70, 0.22)";
  context.lineWidth = width + 4 * factor;
  context.stroke();

  context.beginPath();
  context.moveTo(wx, wy);
  context.lineTo(ex, ey);
  context.strokeStyle = gradient;
  context.lineWidth = width;
  context.stroke();
}

function drawPalm(context, points, factor, gradient) {
  const outline = [0, 5, 9, 13, 17].map((index) => points[index]);
  smoothPath(context, outline);
  context.fillStyle = gradient;
  context.fill();
  context.strokeStyle = SKIN_LINE;
  context.lineWidth = 1.1 * factor;
  context.stroke();
}

// The light catching the pad of the palm.
function drawPalmLight(context, points, scale) {
  const [ax, ay] = points[0];
  const [bx, by] = points[9];
  const cx = (ax + bx) / 2 - scale * 0.04;
  const cy = (ay + by) / 2 - scale * 0.05;
  const light = context.createRadialGradient(cx, cy, 1, cx, cy, scale * 0.22);
  light.addColorStop(0, "rgba(255, 248, 240, 0.34)");
  light.addColorStop(1, "rgba(255, 248, 240, 0)");
  context.beginPath();
  context.arc(cx, cy, scale * 0.22, 0, Math.PI * 2);
  context.fillStyle = light;
  context.fill();
}

function drawHand(context, landmarks, { x, y, scale, flip, alpha = 1 }) {
  if (!landmarks) return;
  const factor = scale / BASE_HAND_SCALE;
  const points = landmarks.map(([px, py]) => [x + (flip ? -px : px) * scale, y + py * scale]);
  const gradient = skinGradient(context, points);

  context.save();
  context.globalAlpha = alpha;
  context.lineCap = "round";
  context.lineJoin = "round";

  drawForearm(context, points, scale, factor, gradient);

  // Fingers first, palm on top, so the knuckles stay clean.
  for (const finger of FINGERS) {
    strokeChain(context, points, finger, WIDTHS[finger[0]], factor, gradient);
  }

  drawPalm(context, points, factor, gradient);
  drawPalmLight(context, points, scale);

  context.restore();
}

// A warm pool of light behind the hands, so they read on the dark stage.
function drawGlow(context) {
  const glow = context.createRadialGradient(180, 150, 20, 180, 150, 178);
  glow.addColorStop(0, "rgba(255, 176, 74, 0.22)");
  glow.addColorStop(0.55, "rgba(139, 92, 246, 0.14)");
  glow.addColorStop(1, "rgba(139, 92, 246, 0)");
  context.beginPath();
  context.arc(180, 150, 178, 0, Math.PI * 2);
  context.fillStyle = glow;
  context.fill();
}

function drawChip(context, text) {
  if (!text) return;
  context.font = '600 19px "Sora", "Inter", system-ui, sans-serif';
  const width = context.measureText(text).width + 36;

  context.beginPath();
  roundRect(context, 180 - width / 2, 12, width, 34, 17);
  context.fillStyle = "rgba(28, 17, 40, 0.94)";
  context.fill();
  context.strokeStyle = "rgba(255, 176, 74, 0.65)";
  context.lineWidth = 1.5;
  context.stroke();

  context.fillStyle = "#fff6ea";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 180, 30);
  context.textAlign = "start";
}

export default function drawNour(context, width, height, state) {
  const { right = null, left = null, word = "", letter = null, time = 0, motion = {} } = state;

  const scale = Math.min(width / DESIGN_W, height / DESIGN_H);
  const bob = Math.sin(time / 700) * 2.4;

  // Path values are authored small; amplified so a gesture reads at panel size.
  const dx = (motion.rx || 0) * MOTION_X;
  const dy = (motion.ry || 0) * MOTION_Y;
  const handScale = HAND_SCALE * (1 + ((motion.scale || 1) - 1) * MOTION_SCALE);

  context.clearRect(0, 0, width, height);
  context.save();
  context.translate((width - DESIGN_W * scale) / 2, (height - DESIGN_H * scale) / 2 + bob * scale);
  context.scale(scale, scale);

  drawGlow(context);
  drawContactShadow(context, RIGHT_HAND.x + dx * 0.5, RIGHT_HAND.y, handScale);
  drawContactShadow(context, LEFT_HAND.x - dx * 0.5, LEFT_HAND.y, handScale);

  // A faint echo of where the hands just were: travel reads as movement, not as
  // two poses swapping places.
  if (Math.hypot(dx, dy) > 3) {
    drawHand(context, right, {
      x: RIGHT_HAND.x + dx * 0.42,
      y: RIGHT_HAND.y + dy * 0.42,
      scale: handScale,
      flip: true,
      alpha: 0.14,
    });
    drawHand(context, left, {
      x: LEFT_HAND.x - dx * 0.42,
      y: LEFT_HAND.y + dy * 0.42,
      scale: handScale,
      flip: false,
      alpha: 0.14,
    });
  }

  // Positive rx brings both hands towards the centre; negative takes them apart.
  drawHand(context, right, {
    x: RIGHT_HAND.x + dx,
    y: RIGHT_HAND.y + dy,
    scale: handScale,
    flip: true,
  });
  drawHand(context, left, {
    x: LEFT_HAND.x - dx,
    y: LEFT_HAND.y + dy,
    scale: handScale,
    flip: false,
  });

  drawChip(context, letter ? `${word} · ${letter}` : word);

  context.restore();
}