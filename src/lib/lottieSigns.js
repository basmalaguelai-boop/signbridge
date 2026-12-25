// Sign language as Lottie.
//
// Every word is turned into a Lottie animation: the 21 landmarks of each frame
// become shape paths, and the frames become keyframes. Nothing is fetched — the
// animation data is built from the pose data the classifier already uses, then
// played by lottie-web.
//
// Design box is 360 x 300; lottie-web scales it to the panel and keeps the
// aspect ratio, exactly like the canvas used to.

import { framesForWord, makeHand } from "@/lib/signPoses";

const DESIGN_W = 360;
const DESIGN_H = 300;

const HAND_SCALE = 122;
const RIGHT_HAND = { x: 112, y: 206 };
const LEFT_HAND = { x: 248, y: 206 };
const MOTION_X = 2.4;
const MOTION_Y = 2.0;
const MOTION_SCALE = 1.8;
const BASE_HAND_SCALE = 80;

// Lottie timebase. One pose lasts 360ms at normal speed, which is 11 frames at
// 30fps — the speed slider is applied by the player, not baked in here.
const FR = 30;
const POSE_FRAMES = 11;

const SKIN = [0.972, 0.792, 0.66, 1];
const SKIN_LIGHT = [1, 0.902, 0.824, 1];
const SKIN_DEEP = [0.878, 0.631, 0.506, 1];

// Ease in and out of every pose, so the hands settle into a shape and leave it
// smoothly instead of sliding at a constant speed.
const EASE = { i: { x: [0.667], y: [1] }, o: { x: [0.333], y: [0] } };

// Landmark groups, and the stroke width each one is drawn with at base size.
const FINGERS = [
  { joints: [1, 2, 3, 4], width: 13 },
  { joints: [5, 6, 7, 8], width: 12.4 },
  { joints: [9, 10, 11, 12], width: 12.4 },
  { joints: [13, 14, 15, 16], width: 11.4 },
  { joints: [17, 18, 19, 20], width: 10.4 },
];

const PALM = [0, 5, 9, 13, 17];

const round1 = (value) => Math.round(value * 10) / 10;

function placement(frame, side) {
  const motion = frame.motion || {};
  const dx = (motion.rx || 0) * MOTION_X;
  const dy = (motion.ry || 0) * MOTION_Y;
  const scale = HAND_SCALE * (1 + ((motion.scale || 1) - 1) * MOTION_SCALE);

  return side === "right"
    ? { x: (frame.left ? RIGHT_HAND.x : DESIGN_W / 2) + dx, y: RIGHT_HAND.y + dy, scale, flip: true }
    : { x: LEFT_HAND.x - dx, y: LEFT_HAND.y + dy, scale, flip: false };
}

function place(landmarks, { x, y, scale, flip }) {
  return landmarks.map(([px, py]) => [round1(x + (flip ? -px : px) * scale), round1(y + py * scale)]);
}

function linePath(points) {
  const v = points.map(([x, y]) => [x, y]);
  return { c: false, v, i: v.map(() => [0, 0]), o: v.map(() => [0, 0]) };
}

// A closed curve through the palm's points: a palm is rounded, never a polygon.
function palmPath(points) {
  const corners = PALM.map((index) => points[index]);
  const total = corners.length;
  const v = [];
  const i = [];
  const o = [];

  for (let index = 0; index < total; index += 1) {
    const previous = corners[(index - 1 + total) % total];
    const next = corners[(index + 1) % total];
    const tx = (next[0] - previous[0]) / 6;
    const ty = (next[1] - previous[1]) / 6;
    v.push(corners[index]);
    i.push([round1(-tx), round1(-ty)]);
    o.push([round1(tx), round1(ty)]);
  }

  return { c: true, v, i, o };
}

function forearmPoints(points, scale) {
  const [wx, wy] = points[0];
  const [mx, my] = points[9];
  let dx = wx - mx;
  let dy = wy - my;
  const length = Math.hypot(dx, dy) || 1;
  dx /= length;
  dy /= length;
  return [
    [wx, wy],
    [round1(wx + dx * scale * 0.36), round1(wy + dy * scale * 0.36)],
  ];
}

// A path that changes shape from frame to frame is one animated property.
function pathProp(paths) {
  if (paths.length === 1) return { a: 0, k: paths[0] };
  return {
    a: 1,
    k: paths.map((path, index) =>
      index === paths.length - 1
        ? { t: index * POSE_FRAMES, s: [path] }
        : { t: index * POSE_FRAMES, s: [path], e: [paths[index + 1]], ...EASE },
    ),
  };
}

function widthProp(values) {
  if (values.every((value) => value === values[0])) return { a: 0, k: values[0] };
  return {
    a: 1,
    k: values.map((value, index) =>
      index === values.length - 1
        ? { t: index * POSE_FRAMES, s: [value] }
        : { t: index * POSE_FRAMES, s: [value], e: [values[index + 1]], ...EASE },
    ),
  };
}

// Every group ends with its own transform. The player reads it while building the
// layer, and without it the group — and the whole hand — is never drawn.
// Each group needs its own transform object: the player tracks groups by identity,
// so one shared instance makes every group after the first render as nothing.
const groupTransform = () => ({
  ty: "tr",
  nm: "Transform",
  p: { a: 0, k: [0, 0] },
  a: { a: 0, k: [0, 0] },
  s: { a: 0, k: [100, 100] },
  r: { a: 0, k: 0 },
  o: { a: 0, k: 100 },
  sk: { a: 0, k: 0 },
  sa: { a: 0, k: 0 },
});

function shapeGroup(name, path, style) {
  return { ty: "gr", nm: name, it: [{ ty: "sh", ks: path }, style, groupTransform()] };
}

function handLayer(frames, side, index) {
  if (frames.some((frame) => !frame[side])) return null;

  const placed = frames.map((frame) => place(frame[side], placement(frame, side)));
  const scales = frames.map((frame) => placement(frame, side).scale);

  const shapes = [
    shapeGroup("palm", pathProp(placed.map(palmPath)), {
      ty: "fl",
      c: { a: 0, k: SKIN },
      o: { a: 0, k: 100 },
      r: 1,
      bm: 0,
    }),
  ];

  for (const finger of FINGERS) {
    const widths = scales.map((scale) => round1((finger.width * scale) / BASE_HAND_SCALE));
    shapes.push(
      shapeGroup("finger", pathProp(placed.map((points) => linePath(finger.joints.map((joint) => points[joint])))), {
        ty: "st",
        c: { a: 0, k: SKIN_LIGHT },
        o: { a: 0, k: 100 },
        w: widthProp(widths),
        lc: 2,
        lj: 2,
        ml: 4,
        bm: 0,
      }),
    );
  }

  const forearmWidths = scales.map((scale) => round1(scale * 0.36));
  shapes.push(
    shapeGroup("forearm", pathProp(placed.map((points, frameIndex) => linePath(forearmPoints(points, scales[frameIndex])))), {
      ty: "st",
      c: { a: 0, k: SKIN },
      o: { a: 0, k: 100 },
      w: widthProp(forearmWidths),
      lc: 2,
      lj: 2,
      ml: 4,
      bm: 0,
    }),
  );

  return {
    ddd: 0,
    ind: index,
    ty: 4,
    nm: side,
    sr: 1,
    ks: {
      o: { a: 0, k: 100 },
      r: { a: 0, k: 0 },
      p: { a: 0, k: [0, 0, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes,
    ip: 0,
    op: (frames.length - 1) * POSE_FRAMES + 1,
    st: 0,
    bm: 0,
  };
}

const cache = new Map();

export function buildSignAnimation(word) {
  const key = (word || "").trim().toUpperCase();
  const cached = cache.get(key);
  if (cached) return cached;

  // The idle panel shows two open hands, not a single curled hand off to one side.
  // Keep these display-only poses separate from the recognition model.
  const frames = key ? framesForWord(key).frames : [{
    right: makeHand({ curl: [0.08, 0, 0, 0, 0], spread: 10, tilt: -5 }),
    left: makeHand({ curl: [0.08, 0, 0, 0, 0], spread: 10, tilt: 5 }),
  }];
  const layers = [handLayer(frames, "right", 1), handLayer(frames, "left", 2)].filter(Boolean);

  const data = {
    v: "5.7.4",
    fr: FR,
    ip: 0,
    op: (frames.length - 1) * POSE_FRAMES + 1,
    w: DESIGN_W,
    h: DESIGN_H,
    nm: "Nour",
    ddd: 0,
    assets: [],
    layers,
  };

  // A call can produce hundreds of different words; keep the cache small.
  if (cache.size > 60) cache.clear();
  cache.set(key, data);
  return data;
}