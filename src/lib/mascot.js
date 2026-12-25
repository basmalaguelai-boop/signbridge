// Nour, the signing hands of SignBridge.
//
// She is hands only: no body, no face. Every hand is placed finger by finger
// from 21 landmark points — never drawn by hand — so the same pose maths that
// feeds the classifier also performs the gesture. Each frame carries a motion
// (in design pixels) so signs travel instead of holding still.

const SKIN = "#ffd7b8";
const SKIN_DEEP = "#f8c6a1";
const HAND_EDGE = "#b96f52";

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
const WIDTHS = { 1: [16, 14, 12], 5: [15, 13, 11], 9: [15, 13, 11], 13: [14, 12, 10], 17: [13, 11, 9] };

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y + width, x, y, radius);
  context.closePath();
}

function strokeChain(context, points, indices, widths, factor) {
  for (let step = 0; step < indices.length - 1; step += 1) {
    const [x1, y1] = points[indices[step]];
    const [x2, y2] = points[indices[step + 1]];
    const width = widths[step] || widths[widths.length - 1];

    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = HAND_EDGE;
    context.lineWidth = (width + 6) * factor;
    context.stroke();

    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = SKIN;
    context.lineWidth = width * factor;
    context.stroke();
  }
}

// A short forearm below the wrist: it stops the hand from floating, without
// bringing an arm or a body back into the picture.
function drawForearm(context, points, scale, factor) {
  const [wx, wy] = points[0];
  const [mx, my] = points[9];
  let dx = wx - mx;
  let dy = wy - my;
  const length = Math.hypot(dx, dy) || 1;
  dx /= length;
  dy /= length;

  const ex = wx + dx * scale * 0.4;
  const ey = wy + dy * scale * 0.4;
  const width = 0.38 * scale;

  context.beginPath();
  context.moveTo(wx, wy);
  context.lineTo(ex, ey);
  context.strokeStyle = HAND_EDGE;
  context.lineWidth = width + 6 * factor;
  context.stroke();

  context.beginPath();
  context.moveTo(wx, wy);
  context.lineTo(ex, ey);
  context.strokeStyle = SKIN_DEEP;
  context.lineWidth = width;
  context.stroke();
}

function drawHand(context, landmarks, { x, y, scale, flip, alpha = 1 }) {
  if (!landmarks) return;
  const factor = scale / BASE_HAND_SCALE;
  const points = landmarks.map(([px, py]) => [x + (flip ? -px : px) * scale, y + py * scale]);

  context.save();
  context.globalAlpha = alpha;
  context.lineCap = "round";
  context.lineJoin = "round";

  // A soft shadow lifts the hand off the dark stage.
  context.shadowColor = "rgba(20, 8, 40, 0.4)";
  context.shadowBlur = 14;
  context.shadowOffsetY = 6;

  drawForearm(context, points, scale, factor);

  // Fingers first, palm on top, so the knuckles stay clean.
  for (const finger of FINGERS) {
    strokeChain(context, points, finger, WIDTHS[finger[0]], factor);
  }

  const palm = [0, 5, 9, 13, 17].map((index) => points[index]);
  context.beginPath();
  palm.forEach(([px, py], order) => {
    if (order === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  });
  context.closePath();
  context.fillStyle = SKIN;
  context.fill();
  context.strokeStyle = HAND_EDGE;
  context.lineWidth = 4 * factor;
  context.stroke();

  // Palm highlight: the light falls on the upper half of the hand.
  context.beginPath();
  const [ax, ay] = points[0];
  const [bx, by] = points[9];
  context.ellipse((ax + bx) / 2, (ay + by) / 2 - 4 * factor, scale * 0.16, scale * 0.12, 0, 0, Math.PI * 2);
  context.fillStyle = "rgba(255, 240, 226, 0.35)";
  context.fill();

  context.restore();

  // Nails and knuckle dots: they show exactly where each joint sits.
  context.save();
  context.globalAlpha = alpha;
  for (const finger of FINGERS) {
    const tip = points[finger[3]];
    context.beginPath();
    context.ellipse(tip[0], tip[1], 3.4 * factor, 4.2 * factor, 0, 0, Math.PI * 2);
    context.fillStyle = "rgba(255, 255, 255, 0.78)";
    context.fill();
  }
  for (const index of [0, 5, 9, 13, 17]) {
    const [px, py] = points[index];
    context.beginPath();
    context.arc(px, py, 1.7 * factor, 0, Math.PI * 2);
    context.fillStyle = "rgba(231, 154, 118, 0.65)";
    context.fill();
  }
  context.restore();
}

// A warm pool of light behind the hands, so they read on the dark stage.
function drawGlow(context) {
  const glow = context.createRadialGradient(180, 150, 20, 180, 150, 178);
  glow.addColorStop(0, "rgba(255, 176, 74, 0.26)");
  glow.addColorStop(0.55, "rgba(139, 92, 246, 0.16)");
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

  // A faint echo of where the hands just were: travel reads as movement, not as
  // two poses swapping places.
  if (Math.hypot(dx, dy) > 3) {
    drawHand(context, right, {
      x: RIGHT_HAND.x + dx * 0.42,
      y: RIGHT_HAND.y + dy * 0.42,
      scale: handScale,
      flip: true,
      alpha: 0.18,
    });
    drawHand(context, left, {
      x: LEFT_HAND.x - dx * 0.42,
      y: LEFT_HAND.y + dy * 0.42,
      scale: handScale,
      flip: false,
      alpha: 0.18,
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