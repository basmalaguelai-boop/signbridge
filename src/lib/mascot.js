// Nour, the SignBridge mascot.
//
// She is a friendly character, not a realistic human and not a human signer.
// Her hands are placed finger by finger from 21 landmark points per hand — they
// are never drawn by hand — so the same code that reads signs also performs them.

const PEACH = "#ffc59e";
const OUTLINE = "#e28f6e";
const SHIRT = "#e8842f";
const SHIRT_DARK = "#c96a20";
const INK = "#20242c";
const CHEEK = "rgba(226, 122, 122, 0.42)";

const DESIGN_W = 360;
const DESIGN_H = 430;

const FINGERS = [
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

function drawHand(context, landmarks, { x, y, scale, flip }) {
  if (!landmarks) return;
  const points = landmarks.map(([px, py]) => [x + (flip ? -px : px) * scale, y + py * scale]);

  // Fingers first, palm on top, so the knuckles stay clean.
  for (const finger of FINGERS) {
    const width = finger[0] === 1 ? 15 : 13;

    context.lineCap = "round";
    context.lineJoin = "round";

    context.beginPath();
    finger.forEach((index, order) => {
      const [px, py] = points[index];
      if (order === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    });
    context.strokeStyle = OUTLINE;
    context.lineWidth = width + 4.5;
    context.stroke();

    context.beginPath();
    finger.forEach((index, order) => {
      const [px, py] = points[index];
      if (order === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    });
    context.strokeStyle = PEACH;
    context.lineWidth = width;
    context.stroke();
  }

  const palm = [0, 5, 9, 13, 17].map((index) => points[index]);
  context.beginPath();
  palm.forEach(([px, py], order) => {
    if (order === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  });
  context.closePath();
  context.fillStyle = PEACH;
  context.fill();
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.stroke();
}

function drawBody(context) {
  // soft shadow on the floor
  context.beginPath();
  context.ellipse(180, 392, 84, 12, 0, 0, Math.PI * 2);
  context.fillStyle = "rgba(0, 0, 0, 0.28)";
  context.fill();

  // feet
  context.fillStyle = "#2b3240";
  roundRect(context, 140, 356, 34, 22, 11);
  context.fill();
  roundRect(context, 186, 356, 34, 22, 11);
  context.fill();

  // shirt
  roundRect(context, 104, 204, 152, 172, 48);
  context.fillStyle = SHIRT;
  context.fill();

  // collar
  context.beginPath();
  context.ellipse(180, 210, 27, 12, 0, 0, Math.PI * 2);
  context.fillStyle = SHIRT_DARK;
  context.fill();

  // sleeves reaching towards the hands
  context.lineCap = "round";
  [[120, 236, 74, 316], [240, 236, 286, 316]].forEach(([x1, y1, x2, y2]) => {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = SHIRT;
    context.lineWidth = 22;
    context.stroke();

    context.beginPath();
    context.moveTo(x2, y2);
    context.lineTo(x2 + (x2 < 180 ? -6 : 6), y2 + 30);
    context.strokeStyle = PEACH;
    context.lineWidth = 15;
    context.stroke();
  });
}

function drawHead(context, { blink, mouthOpen }) {
  const eyeY = 148;

  // neck
  context.fillStyle = PEACH;
  roundRect(context, 162, 196, 36, 26, 12);
  context.fill();

  context.save();
  context.shadowColor = "rgba(0, 0, 0, 0.35)";
  context.shadowBlur = 20;
  context.shadowOffsetY = 8;
  roundRect(context, 118, 88, 124, 126, 38);
  context.fillStyle = PEACH;
  context.fill();
  context.restore();

  roundRect(context, 118, 88, 124, 126, 38);
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3.5;
  context.stroke();

  // three hair curls
  context.strokeStyle = INK;
  context.lineWidth = 7;
  context.lineCap = "round";
  [[150, 80, 11], [180, 73, 13], [210, 80, 11]].forEach(([cx, cy, radius]) => {
    context.beginPath();
    context.arc(cx, cy, radius, Math.PI * 1.02, Math.PI * 1.98);
    context.stroke();
  });

  // eyebrows
  context.strokeStyle = INK;
  context.lineWidth = 4;
  [156, 204].forEach((x) => {
    context.beginPath();
    context.moveTo(x - 12, eyeY - 22);
    context.quadraticCurveTo(x, eyeY - 28, x + 12, eyeY - 22);
    context.stroke();
  });

  // eyes with a sparkle
  [156, 204].forEach((x) => {
    if (blink) {
      context.beginPath();
      context.strokeStyle = INK;
      context.lineWidth = 4;
      context.moveTo(x - 9, eyeY);
      context.lineTo(x + 9, eyeY);
      context.stroke();
      return;
    }
    context.beginPath();
    context.arc(x, eyeY, 8, 0, Math.PI * 2);
    context.fillStyle = INK;
    context.fill();
    context.beginPath();
    context.arc(x - 2.6, eyeY - 2.6, 2.4, 0, Math.PI * 2);
    context.fillStyle = "#ffffff";
    context.fill();
  });

  // cheeks
  context.fillStyle = CHEEK;
  [[139, 172], [221, 172]].forEach(([cx, cy]) => {
    context.beginPath();
    context.ellipse(cx, cy, 13, 7.5, 0, 0, Math.PI * 2);
    context.fill();
  });

  // mouth: a gentle smile that opens while she "speaks" the word
  if (mouthOpen) {
    context.beginPath();
    context.ellipse(180, 180, 12, 9, 0, 0, Math.PI * 2);
    context.fillStyle = "#8c3b32";
    context.fill();
    context.strokeStyle = OUTLINE;
    context.lineWidth = 2.5;
    context.stroke();
  } else {
    context.beginPath();
    context.strokeStyle = INK;
    context.lineWidth = 4;
    context.lineCap = "round";
    context.moveTo(168, 176);
    context.quadraticCurveTo(180, 188, 192, 176);
    context.stroke();
  }
}

function drawChip(context, text) {
  if (!text) return;
  context.font = '600 19px "Sora", "Inter", system-ui, sans-serif';
  const width = context.measureText(text).width + 34;

  context.beginPath();
  roundRect(context, 180 - width / 2, 224, width, 34, 17);
  context.fillStyle = "rgba(13, 17, 23, 0.92)";
  context.fill();
  context.strokeStyle = "rgba(245, 166, 35, 0.6)";
  context.lineWidth = 1.5;
  context.stroke();

  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 180, 242);
  context.textAlign = "start";
}

export default function drawNour(context, width, height, state) {
  const { right = null, left = null, word = "", letter = null, speaking = false, time = 0 } = state;

  const scale = Math.min(width / DESIGN_W, height / DESIGN_H);
  const bob = Math.sin(time / 700) * 2.6;
  const blink = Math.sin(time / 1550) > 0.985;
  const mouthOpen = speaking && Math.sin(time / 190) > 0.1;

  context.clearRect(0, 0, width, height);
  context.save();
  context.translate((width - DESIGN_W * scale) / 2, (height - DESIGN_H * scale) / 2 + bob * scale);
  context.scale(scale, scale);

  drawBody(context);
  drawHead(context, { blink, mouthOpen });

  drawHand(context, right, { x: 92, y: 356, scale: 58, flip: true });
  drawHand(context, left, { x: 268, y: 356, scale: 58, flip: false });

  drawChip(context, letter ? `${word} · ${letter}` : word);

  context.restore();
}