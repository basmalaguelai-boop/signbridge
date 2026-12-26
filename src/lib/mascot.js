// Nour, the SignBridge mascot.
//
// She is a friendly character, not a realistic human and not a human signer.
// Her hands are placed finger by finger from 21 landmark points per hand — they
// are never drawn by hand — so the same code that reads signs also performs them.
// Each frame can carry a motion (in design pixels) so signs move, not just hold.

const SKIN = "#ffd7b8";
const SKIN_LINE = "#e79a76";
const HAND_EDGE = "#b96f52";
const SKIN_LIGHT = "#fff0e2";
const HOODIE = "#8b5cf6";
const HOODIE_DEEP = "#6d3fd6";
const TRIM = "#ffb04a";
const HAIR = "#3b2a4d";
const INK = "#241a30";
const CHEEK = "rgba(255, 138, 138, 0.45)";

const DESIGN_W = 360;
const DESIGN_H = 420;

// Hands are the sign: they get the room. Bigger hands and amplified travel are
// what make a gesture readable at the size this panel is shown.
const HAND_SCALE = 80;
const RIGHT_HAND = { x: 82, y: 344 };
const LEFT_HAND = { x: 278, y: 344 };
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
const WIDTHS = { 1: [16, 14, 12], 5: [15, 13, 11], 9: [15, 13, 11], 13: [14, 12, 10], 17: [13, 11, 9] };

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
    context.lineWidth = width + 6;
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
  context.shadowColor = "rgba(20, 8, 40, 0.35)";
  context.shadowBlur = 12;
  context.shadowOffsetY = 5;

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
  context.lineWidth = 4;
  context.stroke();

  // Palm highlight: the light falls on the upper half of the hand.
  context.beginPath();
  const [ax, ay] = points[0];
  const [bx, by] = points[9];
  context.ellipse((ax + bx) / 2, (ay + by) / 2 - 4, scale * 0.16, scale * 0.12, 0, 0, Math.PI * 2);
  context.fillStyle = "rgba(255, 240, 226, 0.35)";
  context.fill();

  context.restore();

  // Landmark dots and nails: they show exactly where each joint sits.
  for (const finger of FINGERS) {
    const tip = points[finger[3]];
    context.beginPath();
    context.ellipse(tip[0], tip[1], 3.4, 4.2, 0, 0, Math.PI * 2);
    context.fillStyle = "rgba(255, 255, 255, 0.75)";
    context.fill();
  }
  for (const index of [0, 5, 9, 13, 17]) {
    const [px, py] = points[index];
    context.beginPath();
    context.arc(px, py, 1.7, 0, Math.PI * 2);
    context.fillStyle = "rgba(231, 154, 118, 0.65)";
    context.fill();
  }
}

function drawGlow(context) {
  const glow = context.createRadialGradient(180, 210, 20, 180, 210, 190);
  glow.addColorStop(0, "rgba(255, 176, 74, 0.22)");
  glow.addColorStop(0.55, "rgba(139, 92, 246, 0.16)");
  glow.addColorStop(1, "rgba(139, 92, 246, 0)");
  context.beginPath();
  context.arc(180, 210, 190, 0, Math.PI * 2);
  context.fillStyle = glow;
  context.fill();
}

function drawBody(context) {
  // soft shadow on the floor
  context.beginPath();
  context.ellipse(180, 386, 80, 12, 0, 0, Math.PI * 2);
  context.fillStyle = "rgba(20, 6, 36, 0.35)";
  context.fill();

  // feet
  context.fillStyle = "#43315c";
  roundRect(context, 142, 352, 34, 22, 11);
  context.fill();
  roundRect(context, 184, 352, 34, 22, 11);
  context.fill();

  // arms, drawn before the hoodie so the sleeves sit under the shoulders
  context.lineCap = "round";
  [
    [126, 240, RIGHT_HAND.x + 6, RIGHT_HAND.y - 18],
    [234, 240, LEFT_HAND.x - 6, LEFT_HAND.y - 18],
  ].forEach(([x1, y1, x2, y2]) => {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = HOODIE_DEEP;
    context.lineWidth = 26;
    context.stroke();
  });

  // hoodie
  roundRect(context, 104, 212, 152, 164, 52);
  context.fillStyle = HOODIE;
  context.fill();

  // hood collar
  context.beginPath();
  context.ellipse(180, 214, 36, 15, 0, 0, Math.PI * 2);
  context.fillStyle = HOODIE_DEEP;
  context.fill();

  // pocket
  context.beginPath();
  context.moveTo(148, 330);
  context.quadraticCurveTo(180, 350, 212, 330);
  context.strokeStyle = "rgba(255, 176, 74, 0.75)";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.stroke();

  // little star pin
  context.save();
  context.translate(212, 250);
  context.fillStyle = TRIM;
  context.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? 8 : 3.6;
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
    context.ellipse(cx, cy, 15, 8, 0, 0, Math.PI * 2);
    context.fillStyle = TRIM;
    context.fill();
  });
}

function drawHead(context, { blink, mouthOpen }) {
  const eyeY = 150;

  // neck
  context.fillStyle = SKIN;
  roundRect(context, 162, 196, 36, 26, 13);
  context.fill();

  // head
  context.save();
  context.shadowColor = "rgba(20, 6, 36, 0.35)";
  context.shadowBlur = 18;
  context.shadowOffsetY = 8;
  roundRect(context, 112, 78, 136, 132, 50);
  context.fillStyle = SKIN;
  context.fill();
  context.restore();

  roundRect(context, 112, 78, 136, 132, 50);
  context.strokeStyle = SKIN_LINE;
  context.lineWidth = 3.5;
  context.stroke();

  // hair: fringe plus two little buns
  context.fillStyle = HAIR;
  context.beginPath();
  context.moveTo(114, 108);
  context.quadraticCurveTo(126, 70, 180, 70);
  context.quadraticCurveTo(234, 70, 246, 108);
  context.quadraticCurveTo(222, 92, 196, 102);
  context.quadraticCurveTo(180, 96, 166, 104);
  context.quadraticCurveTo(140, 92, 114, 108);
  context.closePath();
  context.fill();

  [
    [124, 84, 17],
    [236, 84, 17],
  ].forEach(([cx, cy, radius]) => {
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fillStyle = HAIR;
    context.fill();
    context.beginPath();
    context.arc(cx - 5, cy - 5, 4, 0, Math.PI * 2);
    context.fillStyle = "rgba(255, 255, 255, 0.14)";
    context.fill();
  });

  // cheeks
  context.fillStyle = CHEEK;
  [
    [136, 174],
    [224, 174],
  ].forEach(([cx, cy]) => {
    context.beginPath();
    context.ellipse(cx, cy, 15, 8.5, 0, 0, Math.PI * 2);
    context.fill();
  });

  // eyes, with a highlight and a tiny star
  [152, 208].forEach((x) => {
    if (blink) {
      context.beginPath();
      context.strokeStyle = INK;
      context.lineWidth = 4.5;
      context.lineCap = "round";
      context.moveTo(x - 10, eyeY);
      context.quadraticCurveTo(x, eyeY + 4, x + 10, eyeY);
      context.stroke();
      return;
    }
    context.beginPath();
    context.ellipse(x, eyeY, 9.5, 11, 0, 0, Math.PI * 2);
    context.fillStyle = INK;
    context.fill();
    context.beginPath();
    context.arc(x - 3, eyeY - 4, 3.6, 0, Math.PI * 2);
    context.fillStyle = "#ffffff";
    context.fill();
    context.beginPath();
    context.arc(x + 3.4, eyeY + 4, 1.7, 0, Math.PI * 2);
    context.fillStyle = "rgba(255, 255, 255, 0.7)";
    context.fill();
  });

  // eyebrows: soft, so she reads friendly rather than surprised
  context.strokeStyle = "rgba(59, 42, 77, 0.75)";
  context.lineWidth = 3.4;
  [152, 208].forEach((x) => {
    context.beginPath();
    context.moveTo(x - 11, eyeY - 24);
    context.quadraticCurveTo(x, eyeY - 29, x + 11, eyeY - 24);
    context.stroke();
  });

  // mouth
  if (mouthOpen) {
    context.beginPath();
    context.ellipse(180, 186, 13, 10, 0, 0, Math.PI * 2);
    context.fillStyle = "#8c3b32";
    context.fill();
    context.beginPath();
    context.ellipse(180, 191, 7, 4, 0, 0, Math.PI * 2);
    context.fillStyle = "#d9736b";
    context.fill();
    context.beginPath();
    context.ellipse(180, 186, 13, 10, 0, 0, Math.PI * 2);
    context.strokeStyle = SKIN_LINE;
    context.lineWidth = 2.5;
    context.stroke();
  } else {
    context.beginPath();
    context.strokeStyle = INK;
    context.lineWidth = 4;
    context.lineCap = "round";
    context.moveTo(170, 182);
    context.quadraticCurveTo(180, 193, 190, 182);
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
  context.fillStyle = "rgba(255, 200, 120, 0.85)";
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
  const { right = null, left = null, word = "", letter = null, speaking = false, time = 0, motion = {} } = state;

  const scale = Math.min(width / DESIGN_W, height / DESIGN_H);
  const bob = Math.sin(time / 700) * 2.4;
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