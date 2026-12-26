// Nour, the SignBridge mascot.
//
// She is a friendly character, not a realistic human and not a human signer.
// Her hands are placed finger by finger from 21 landmark points per hand — they
// are never drawn by hand — so the same code that reads signs also performs them.
// Each frame can carry a motion (in design pixels) so signs move, not just hold.

const SKIN = "#f4ddca";
const SKIN_SHADE = "#dfbca6";
const HAND_EDGE = "#c6a690";
const HOODIE = "#12766f";
const HOODIE_DEEP = "#0b5a55";
const HOODIE_LIGHT = "#1b948b";
const TRIM = "#7fe3d2";
const HAIR = "#3c2718";
const HAIR_LIGHT = "#5c3b26";
const INK = "#14202b";
const EYE = "#fff8ef";
const IRIS = "#5a3520";
const CHEEK = "rgba(214, 132, 132, 0.26)";
const SHOE = "#1b2a36";

const DESIGN_W = 360;
const DESIGN_H = 420;

const TAU = Math.PI * 2;

// The face: one oval, so nothing about her reads as a mask.
const HEAD = { cx: 180, cy: 144, rx: 60, ry: 64 };
const EYE_Y = 148;

// Hands are the sign: they get the room. Bigger hands and amplified travel are
// what make a gesture readable at the size this panel is shown.
const HAND_SCALE = 68;
const RIGHT_HAND = { x: 88, y: 338 };
const LEFT_HAND = { x: 272, y: 338 };
const MOTION_X = 2.6;
const MOTION_Y = 2.1;
const MOTION_SCALE = 1.8;

const FINGERS = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
];

// Widths along one finger: knuckle, middle joint, tip.
const WIDTHS = { 1: [11, 9.5, 8], 5: [11, 9.5, 8], 9: [11, 9.5, 8], 13: [10, 8.5, 7], 17: [9, 7.5, 6.5] };

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function strokeChain(context, points, indices, widths) {
  for (let step = 0; step < indices.length - 1; step += 1) {
    const [x1, y1] = points[indices[step]];
    const [x2, y2] = points[indices[step + 1]];
    const width = widths[step] || widths[widths.length - 1];

    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = HAND_EDGE;
    context.lineWidth = width + 3.5;
    context.stroke();

    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = SKIN;
    context.lineWidth = width;
    context.stroke();
  }
}

function drawHand(context, landmarks, { x, y, scale, flip }) {
  if (!landmarks) return;
  const points = landmarks.map(([px, py]) => [x + (flip ? -px : px) * scale, y + py * scale]);

  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";

  // A soft shadow makes the hand read as in front of the body.
  context.shadowColor = "rgba(8, 20, 32, 0.32)";
  context.shadowBlur = 10;
  context.shadowOffsetY = 4;

  // Fingers first, palm on top, so the knuckles stay clean.
  for (const finger of FINGERS) {
    strokeChain(context, points, finger, WIDTHS[finger[0]]);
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
  context.lineWidth = 3.5;
  context.stroke();

  // Palm highlight: the light falls on the upper half of the hand.
  context.beginPath();
  const [ax, ay] = points[0];
  const [bx, by] = points[9];
  context.ellipse((ax + bx) / 2, (ay + by) / 2 - 4, scale * 0.16, scale * 0.12, 0, 0, TAU);
  context.fillStyle = "rgba(236, 248, 252, 0.45)";
  context.fill();

  context.restore();

  // Soft nails and knuckles: they show where each joint sits without dots.
  for (const finger of FINGERS) {
    const tip = points[finger[3]];
    context.beginPath();
    context.ellipse(tip[0], tip[1], 2.6, 3.2, 0, 0, TAU);
    context.fillStyle = "rgba(255, 255, 255, 0.45)";
    context.fill();
  }
  for (const index of [0, 5, 9, 13, 17]) {
    const [px, py] = points[index];
    context.beginPath();
    context.arc(px, py, 1.4, 0, TAU);
    context.fillStyle = "rgba(120, 160, 190, 0.35)";
    context.fill();
  }
}

// A warm pool of light, so she stands in the same room as the rest of the app.
function drawGlow(context) {
  const glow = context.createRadialGradient(180, 214, 24, 180, 214, 190);
  glow.addColorStop(0, "rgba(79, 168, 224, 0.22)");
  glow.addColorStop(0.58, "rgba(18, 118, 111, 0.14)");
  glow.addColorStop(1, "rgba(18, 118, 111, 0)");
  context.beginPath();
  context.arc(180, 214, 190, 0, TAU);
  context.fillStyle = glow;
  context.fill();
}

function drawBody(context) {
  // soft shadow on the floor
  context.beginPath();
  context.ellipse(180, 384, 74, 11, 0, 0, TAU);
  context.fillStyle = "rgba(8, 20, 32, 0.26)";
  context.fill();

  // feet
  context.fillStyle = SHOE;
  roundRect(context, 146, 356, 30, 20, 10);
  context.fill();
  roundRect(context, 184, 356, 30, 20, 10);
  context.fill();

  // arms, drawn before the hoodie so the sleeves sit under the shoulders
  context.lineCap = "round";
  [
    [130, 244, RIGHT_HAND.x + 6, RIGHT_HAND.y - 18],
    [230, 244, LEFT_HAND.x - 6, LEFT_HAND.y - 18],
  ].forEach(([x1, y1, x2, y2]) => {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = HOODIE_DEEP;
    context.lineWidth = 24;
    context.stroke();
  });

  // hoodie
  roundRect(context, 108, 214, 144, 162, 48);
  context.fillStyle = HOODIE;
  context.fill();

  // light down the left shoulder
  context.save();
  roundRect(context, 108, 214, 144, 162, 48);
  context.clip();
  const sheen = context.createLinearGradient(108, 214, 190, 330);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  sheen.addColorStop(0.6, "rgba(255, 255, 255, 0)");
  context.fillStyle = sheen;
  context.fillRect(108, 214, 144, 162);
  context.restore();

  // hood collar
  context.beginPath();
  context.ellipse(180, 216, 34, 14, 0, 0, TAU);
  context.fillStyle = HOODIE_DEEP;
  context.fill();
  context.beginPath();
  context.ellipse(180, 214, 24, 9, 0, 0, TAU);
  context.fillStyle = HOODIE_LIGHT;
  context.fill();

  // pocket
  context.beginPath();
  context.moveTo(150, 330);
  context.quadraticCurveTo(180, 348, 210, 330);
  context.strokeStyle = "rgba(127, 227, 210, 0.85)";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.stroke();

  // little star pin
  context.save();
  context.translate(214, 248);
  context.fillStyle = TRIM;
  context.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? 7.5 : 3.4;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  context.fill();
  context.restore();

  // cuffs
  [[RIGHT_HAND.x + 6, RIGHT_HAND.y - 26], [LEFT_HAND.x - 6, LEFT_HAND.y - 26]].forEach(([cx, cy]) => {
    context.beginPath();
    context.ellipse(cx, cy, 14, 7.5, 0, 0, TAU);
    context.fillStyle = TRIM;
    context.fill();
  });
}

function drawEye(context, x, blink) {
  if (blink) {
    context.beginPath();
    context.strokeStyle = INK;
    context.lineWidth = 3.6;
    context.lineCap = "round";
    context.moveTo(x - 8.5, EYE_Y);
    context.quadraticCurveTo(x, EYE_Y + 3.5, x + 8.5, EYE_Y);
    context.stroke();
    return;
  }

  // white of the eye, then a warm iris — never a solid black stare
  context.beginPath();
  context.ellipse(x, EYE_Y, 9, 9, 0, 0, TAU);
  context.fillStyle = EYE;
  context.fill();
  context.strokeStyle = "rgba(8, 20, 32, 0.16)";
  context.lineWidth = 1.5;
  context.stroke();

  context.beginPath();
  context.arc(x, EYE_Y + 0.6, 5.2, 0, TAU);
  context.fillStyle = IRIS;
  context.fill();

  context.beginPath();
  context.arc(x, EYE_Y + 1, 2.4, 0, TAU);
  context.fillStyle = INK;
  context.fill();

  context.beginPath();
  context.arc(x - 2.2, EYE_Y - 2.4, 1.9, 0, TAU);
  context.fillStyle = "#ffffff";
  context.fill();

  // a soft lid, so the eye is held rather than floating
  context.beginPath();
  context.strokeStyle = "rgba(8, 20, 32, 0.45)";
  context.lineWidth = 2.2;
  context.lineCap = "round";
  context.moveTo(x - 9, EYE_Y - 5.5);
  context.quadraticCurveTo(x, EYE_Y - 10.5, x + 9, EYE_Y - 5.5);
  context.stroke();
}

function drawHead(context, { blink, mouthOpen }) {
  // neck
  context.fillStyle = SKIN;
  roundRect(context, 164, 180, 32, 42, 15);
  context.fill();

  // hair behind the face
  context.beginPath();
  context.ellipse(HEAD.cx, HEAD.cy - 4, 68, 70, 0, 0, TAU);
  context.fillStyle = HAIR;
  context.fill();

  // a bun on each side, so her silhouette is even
  [
    [122, 88],
    [238, 88],
  ].forEach(([cx, cy]) => {
    context.beginPath();
    context.arc(cx, cy, 15, 0, TAU);
    context.fillStyle = HAIR;
    context.fill();
    context.beginPath();
    context.arc(cx - 5, cy - 5, 5, 0, TAU);
    context.fillStyle = "rgba(255, 255, 255, 0.12)";
    context.fill();
  });

  // face
  context.save();
  context.shadowColor = "rgba(8, 20, 32, 0.24)";
  context.shadowBlur = 16;
  context.shadowOffsetY = 7;
  context.beginPath();
  context.ellipse(HEAD.cx, HEAD.cy, HEAD.rx, HEAD.ry, 0, 0, TAU);
  context.fillStyle = SKIN;
  context.fill();
  context.restore();

  context.beginPath();
  context.ellipse(HEAD.cx, HEAD.cy, HEAD.rx, HEAD.ry, 0, 0, TAU);
  context.strokeStyle = SKIN_SHADE;
  context.lineWidth = 2.4;
  context.stroke();

  // fringe: soft and side-swept, so the forehead stays open
  context.beginPath();
  context.moveTo(121, 134);
  context.quadraticCurveTo(124, 80, 180, 77);
  context.quadraticCurveTo(238, 80, 239, 134);
  context.quadraticCurveTo(230, 108, 206, 103);
  context.quadraticCurveTo(188, 116, 164, 105);
  context.quadraticCurveTo(139, 103, 121, 134);
  context.closePath();
  context.fillStyle = HAIR;
  context.fill();

  // one strand of light across the fringe
  context.beginPath();
  context.moveTo(150, 96);
  context.quadraticCurveTo(176, 84, 200, 92);
  context.strokeStyle = HAIR_LIGHT;
  context.lineWidth = 5;
  context.lineCap = "round";
  context.stroke();

  // cheeks
  context.fillStyle = CHEEK;
  [
    [143, 170],
    [217, 170],
  ].forEach(([cx, cy]) => {
    context.beginPath();
    context.ellipse(cx, cy, 13, 7, 0, 0, TAU);
    context.fill();
  });

  drawEye(context, 157, blink);
  drawEye(context, 203, blink);

  // eyebrows: soft arcs, well above the eyes
  context.strokeStyle = "rgba(8, 20, 32, 0.7)";
  context.lineWidth = 3;
  context.lineCap = "round";
  [157, 203].forEach((x) => {
    context.beginPath();
    context.moveTo(x - 10, EYE_Y - 21);
    context.quadraticCurveTo(x, EYE_Y - 25, x + 10, EYE_Y - 20);
    context.stroke();
  });

  // nose: a small soft hook, not a shape
  context.beginPath();
  context.moveTo(177, 162);
  context.quadraticCurveTo(181, 168, 184, 166);
  context.strokeStyle = "rgba(228, 197, 178, 0.9)";
  context.lineWidth = 3;
  context.stroke();

  // mouth
  if (mouthOpen) {
    context.beginPath();
    context.ellipse(180, 187, 10, 8, 0, 0, TAU);
    context.fillStyle = "#a1503c";
    context.fill();
    context.beginPath();
    context.ellipse(180, 190, 5.5, 3, 0, 0, TAU);
    context.fillStyle = "#d97c6c";
    context.fill();
  } else {
    context.beginPath();
    context.strokeStyle = "#a1503c";
    context.lineWidth = 3.6;
    context.lineCap = "round";
    context.moveTo(169, 183);
    context.quadraticCurveTo(180, 193, 191, 183);
    context.stroke();
  }
}

// A few four-point stars drifting around her while a word is being signed.
function drawSparkles(context, time) {
  const stars = [
    [54, 130, 0],
    [316, 168, 1.6],
    [70, 296, 3.1],
    [300, 320, 4.4],
  ];
  context.fillStyle = "rgba(127, 227, 210, 0.9)";
  for (const [x, y, phase] of stars) {
    const pulse = 0.6 + 0.4 * Math.sin(time / 420 + phase);
    const radius = 5 * pulse + 1.5;
    context.save();
    context.translate(x, y + Math.sin(time / 900 + phase) * 4);
    context.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? radius : radius * 0.38;
      const angle = (Math.PI / 4) * i - Math.PI / 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
    context.restore();
  }
}

function drawChip(context, text) {
  if (!text) return;
  context.font = '600 19px "Sora", "Inter", system-ui, sans-serif';
  const width = context.measureText(text).width + 36;

  context.beginPath();
  roundRect(context, 180 - width / 2, 12, width, 34, 17);
  context.fillStyle = "rgba(8, 20, 32, 0.94)";
  context.fill();
  context.strokeStyle = "rgba(242, 180, 94, 0.7)";
  context.lineWidth = 1.5;
  context.stroke();

  context.fillStyle = "#fff6ea";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 180, 30);
  context.textAlign = "start";
}

export default function drawNour(context, width, height, state) {
  const { right = null, left = null, word = "", letter = null, speaking = false, time = 0, motion = {} } = state;

  const scale = Math.min(width / DESIGN_W, height / DESIGN_H);
  const bob = Math.sin(time / 700) * 2.2;
  const blink = Math.sin(time / 1550) > 0.985;
  const mouthOpen = speaking && Math.sin(time / 190) > 0.1;

  // Path values are authored small; amplified so a gesture reads at panel size.
  const dx = (motion.rx || 0) * MOTION_X;
  const dy = (motion.ry || 0) * MOTION_Y;
  const handScale = HAND_SCALE * (1 + ((motion.scale || 1) - 1) * MOTION_SCALE);

  context.clearRect(0, 0, width, height);
  context.save();
  context.translate((width - DESIGN_W * scale) / 2, (height - DESIGN_H * scale) / 2 + bob * scale);
  context.scale(scale, scale);

  drawGlow(context);
  drawBody(context);
  drawHead(context, { blink, mouthOpen });
  if (word) drawSparkles(context, time);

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