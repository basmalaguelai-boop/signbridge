// Nour, the SignBridge mascot.
//
// She is a friendly character, not a realistic human and not a human signer.
// Her hands are placed finger by finger from 21 landmark points per hand — they
// are never drawn by hand — so the same code that reads signs also performs them.
// Each frame can carry a motion (in design pixels) so signs move, not just hold.

const SKIN = "#e0ad84";
const SKIN_SHADE = "#bd8a63";
const HAND_EDGE = "#a4714e";
const HOODIE = "#12766f";
const HOODIE_DEEP = "#0b5a55";
const HOODIE_LIGHT = "#1b948b";
const TRIM = "#7fe3d2";
const HAIR = "#3c2718";
const HAIR_LIGHT = "#5c3b26";
const INK = "#14202b";
const EYE = "#fff8ef";
const IRIS = "#5a3520";
const CHEEK = "rgba(190, 92, 74, 0.26)";
const SHOE = "#1b2a36";
const PANTS = "#2b3f57";
const PANTS_DEEP = "#20303f";

const DESIGN_W = 360;
const DESIGN_H = 420;

const TAU = Math.PI * 2;

// The face: one oval, so nothing about her reads as a mask.
const HEAD = { cx: 180, cy: 144, rx: 60, ry: 64 };
const EYE_Y = 148;

// Hands are the sign: they get the room. Bigger hands and amplified travel are
// what make a gesture readable at the size this panel is shown.
const HAND_SCALE = 58;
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

// One width per finger, so each finger is a single clean shape.
const WIDTHS = { 1: 10, 5: 10.4, 9: 10.4, 13: 9.4, 17: 8.4 };

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

// One smooth curve through a finger's joints: a finger, not a chain of sticks.
function smoothChain(context, points) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length - 1; index += 1) {
    const [cx, cy] = points[index];
    const [nx, ny] = points[index + 1];
    context.quadraticCurveTo(cx, cy, (cx + nx) / 2, (cy + ny) / 2);
  }
  const last = points[points.length - 1];
  context.lineTo(last[0], last[1]);
}

// One finger, drawn as three tapering segments: wide at the knuckle, narrow at
// the tip. A finger of one constant width is what read as a tube.
function drawFinger(context, chain, width, color) {
  context.strokeStyle = color;
  context.lineCap = "round";
  for (let index = 1; index < chain.length; index += 1) {
    const taper = index / (chain.length - 1);
    context.beginPath();
    context.moveTo(chain[index - 1][0], chain[index - 1][1]);
    context.lineTo(chain[index][0], chain[index][1]);
    context.lineWidth = width * (1 - 0.3 * taper);
    context.stroke();
  }
  const [tipX, tipY] = chain[chain.length - 1];
  context.beginPath();
  context.arc(tipX, tipY, width * 0.33, 0, TAU);
  context.fillStyle = color;
  context.fill();
}

function drawHand(context, landmarks, { x, y, scale, flip }) {
  if (!landmarks) return;
  const points = landmarks.map(([px, py]) => [x + (flip ? -px : px) * scale, y + py * scale]);

  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";

  // A soft shadow makes the hand read as in front of the body. Kept light: a
  // heavy one made the fingers look like separate objects laid on top.
  context.shadowColor = "rgba(8, 20, 32, 0.14)";
  context.shadowBlur = 7;
  context.shadowOffsetY = 3;

  // The palm goes down first and the fingers sit on top of it, so the hand
  // reads as one shape instead of a pile of separate pieces.
  const palm = [0, 1, 5, 9, 13, 17].map((index) => points[index]);
  const palmCentre = palm.reduce(
    (acc, [px, py]) => [acc[0] + px / palm.length, acc[1] + py / palm.length],
    [0, 0],
  );
  smoothChain(context, palm);
  context.closePath();
  context.fillStyle = SKIN;
  context.fill();
  context.strokeStyle = HAND_EDGE;
  context.lineWidth = 3;
  context.stroke();

  // Every finger is laid down twice: first all of them in the edge colour, then
  // all of them in skin. Drawing outline-then-fill per finger let a later
  // finger's outline cross an earlier one, which is what made the hand look
  // like a bundle of separate parts.
  const fingers = [4, 3, 2, 1, 0].map((order) => {
    const finger = FINGERS[order];
    const [kx, ky] = points[finger[0]];
    const root = [kx + (palmCentre[0] - kx) * 0.55, ky + (palmCentre[1] - ky) * 0.55];
    return { chain: [root, ...finger.map((index) => points[index])], width: WIDTHS[finger[0]] };
  });

  context.shadowColor = "transparent";
  for (const { chain, width } of fingers) drawFinger(context, chain, width + 2.4, HAND_EDGE);
  for (const { chain, width } of fingers) drawFinger(context, chain, width, SKIN);

  // A last pass of palm skin over the finger bases: it swallows the little
  // outline each finger carries at its root, so the hand reads as one shape
  // with fingers growing out of the palm, the way a hand actually looks.
  context.shadowColor = "transparent";
  smoothChain(context, palm);
  context.closePath();
  context.fillStyle = SKIN;
  context.fill();

  context.restore();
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

  // trousers: two legs from under the sweater down into the shoes
  [[148, 176], [184, 212]].forEach(([left, right]) => {
    roundRect(context, left, 322, right - left, 44, 11);
    context.fillStyle = PANTS;
    context.fill();
  });

  // a soft crease down the outside of each leg, and a cuff above the shoe
  [[162, 1], [198, -1]].forEach(([cx, dir]) => {
    context.beginPath();
    context.moveTo(cx + dir * 5, 344);
    context.lineTo(cx + dir * 3, 366);
    context.strokeStyle = PANTS_DEEP;
    context.lineWidth = 2.6;
    context.lineCap = "round";
    context.stroke();
  });
  [[148, 176], [184, 212]].forEach(([left, right]) => {
    roundRect(context, left, 356, right - left, 12, 6);
    context.fillStyle = PANTS_DEEP;
    context.fill();
  });

  // shoes
  context.fillStyle = SHOE;
  roundRect(context, 148, 364, 28, 18, 9);
  context.fill();
  roundRect(context, 184, 364, 28, 18, 9);
  context.fill();

  // arms, drawn before the sweater so the sleeves sit under the shoulders
  context.lineCap = "round";
  [
    [140, 250, RIGHT_HAND.x + 6, RIGHT_HAND.y - 18],
    [220, 250, LEFT_HAND.x - 6, LEFT_HAND.y - 18],
  ].forEach(([x1, y1, x2, y2]) => {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = HOODIE_DEEP;
    context.lineWidth = 19;
    context.stroke();
  });

  // the hood, bunched behind her neck
  context.beginPath();
  context.ellipse(180, 222, 42, 25, 0, 0, TAU);
  context.fillStyle = HOODIE_DEEP;
  context.fill();

  // the sweater: shoulders, a waist and a hem — a garment, not a pill. Narrower
  // than the head, so it reads as clothing on a person rather than a sack.
  context.beginPath();
  context.moveTo(160, 216);
  context.bezierCurveTo(150, 230, 137, 238, 134, 258);
  context.lineTo(132, 328);
  context.quadraticCurveTo(180, 342, 228, 328);
  context.lineTo(226, 258);
  context.bezierCurveTo(223, 238, 210, 230, 200, 216);
  context.quadraticCurveTo(180, 236, 160, 216);
  context.closePath();
  context.fillStyle = HOODIE;
  context.fill();

  // light down the left shoulder
  context.save();
  context.clip();
  const sheen = context.createLinearGradient(134, 222, 190, 336);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.18)");
  sheen.addColorStop(0.6, "rgba(255, 255, 255, 0)");
  context.fillStyle = sheen;
  context.fillRect(126, 214, 110, 150);
  context.restore();

  // ribbed hem
  context.beginPath();
  context.moveTo(134, 326);
  context.quadraticCurveTo(180, 340, 226, 326);
  context.strokeStyle = HOODIE_DEEP;
  context.lineWidth = 10;
  context.lineCap = "round";
  context.stroke();

  // collar band around the neckline
  context.beginPath();
  context.moveTo(160, 217);
  context.quadraticCurveTo(180, 239, 200, 217);
  context.strokeStyle = HOODIE_LIGHT;
  context.lineWidth = 7;
  context.stroke();

  // drawstrings
  [
    [169, 236],
    [191, 236],
  ].forEach(([x, y]) => {
    const drift = x < 180 ? -4 : 4;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + drift, y + 26);
    context.strokeStyle = TRIM;
    context.lineWidth = 3.5;
    context.stroke();
    context.beginPath();
    context.arc(x + drift, y + 29, 3, 0, TAU);
    context.fillStyle = TRIM;
    context.fill();
  });

  // pocket
  context.beginPath();
  context.moveTo(156, 312);
  context.quadraticCurveTo(180, 326, 204, 312);
  context.strokeStyle = "rgba(127, 227, 210, 0.85)";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.stroke();

  // little star pin
  context.save();
  context.translate(210, 244);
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
    context.ellipse(cx, cy, 11, 6, 0, 0, TAU);
    context.fillStyle = TRIM;
    context.fill();
  });
}

function drawEye(context, x, blink, dir) {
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

  // lashes: three flicks off the outer corner
  context.strokeStyle = INK;
  context.lineWidth = 2.6;
  [
    [8, -6, 13.5, -10.5],
    [5, -8.6, 10, -14],
    [1.5, -10.2, 3.5, -15.5],
  ].forEach(([bx, by, tx, ty]) => {
    context.beginPath();
    context.moveTo(x + dir * bx, EYE_Y + by);
    context.lineTo(x + dir * tx, EYE_Y + ty);
    context.stroke();
  });
}

function drawHead(context, { blink, mouthOpen }) {
  // neck
  context.fillStyle = SKIN;
  roundRect(context, 164, 180, 32, 42, 15);
  context.fill();

  // Hair behind the head, cut off at the cheek line: the skull is covered, but
  // no dark mass ever hangs below the jaw, which is what read as a beard.
  context.save();
  context.beginPath();
  context.ellipse(HEAD.cx, HEAD.cy - 2, 70, 74, 0, 0, TAU);
  context.clip();
  context.fillStyle = HAIR;
  context.fillRect(0, 0, DESIGN_W, 162);
  context.restore();

  // A plait down each side, one over each shoulder, falling just outside the
  // jaw so no dark shape ever sits under the chin.
  const drawBraid = (flip) => {
    const segments = [
      [244, 154, 0.4],
      [250, 176, -0.4],
      [245, 198, 0.4],
      [251, 220, -0.4],
      [246, 242, 0.4],
      [252, 264, -0.4],
      [248, 286, 0.3],
    ];
    context.fillStyle = HAIR;
    segments.forEach(([bx, by, angle], index) => {
      context.save();
      context.translate(flip ? DESIGN_W - bx : bx, by);
      context.rotate(flip ? -angle : angle);
      context.beginPath();
      context.ellipse(0, 0, 14, 11, 0, 0, TAU);
      context.fill();
      if (index % 2 === 0) {
        context.beginPath();
        context.ellipse(flip ? 2 : -2, -2, 9, 5, 0, Math.PI * 0.1, Math.PI * 1.1);
        context.strokeStyle = HAIR_LIGHT;
        context.lineWidth = 2.4;
        context.stroke();
      }
      context.restore();
    });

    // the tie at the end of the plait
    const tx = flip ? DESIGN_W - 248 : 248;
    const out = flip ? -8 : 8;
    roundRect(context, tx - 8, 294, 16, 9, 4.5);
    context.fillStyle = TRIM;
    context.fill();
    context.beginPath();
    context.moveTo(tx, 303);
    context.quadraticCurveTo(tx + out, 316, tx, 324);
    context.quadraticCurveTo(tx - out, 316, tx, 303);
    context.fillStyle = HAIR;
    context.fill();
  };
  drawBraid(false);
  drawBraid(true);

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

  // fringe: parted near the middle, sweeping softly away from the face
  const drawSweep = () => {
    context.beginPath();
    context.moveTo(181, 74);
    context.bezierCurveTo(150, 76, 121, 94, 119, 138);
    context.quadraticCurveTo(127, 110, 149, 101);
    context.quadraticCurveTo(169, 94, 181, 82);
    context.closePath();
    context.fill();
  };
  context.fillStyle = HAIR;
  drawSweep();
  context.save();
  context.translate(360, 0);
  context.scale(-1, 1);
  drawSweep();
  context.restore();

  // the part line
  context.beginPath();
  context.moveTo(181, 76);
  context.lineTo(181, 88);
  context.strokeStyle = "rgba(255, 255, 255, 0.16)";
  context.lineWidth = 2;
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

  drawEye(context, 157, blink, -1);
  drawEye(context, 203, blink, 1);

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
  context.strokeStyle = "rgba(176, 120, 88, 0.85)";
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