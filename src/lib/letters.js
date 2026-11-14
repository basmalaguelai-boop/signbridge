// Fingerspelled letters, read from one hand.
//
// The camera reads any word of the language this way: hold one letter at a time
// and the reader writes it down. Each letter is a prototype handshape, and a
// letter is only accepted when the hand sits inside that letter's own radius —
// measured as half the distance to the closest other letter, so letters that
// look alike (R and U, M and N) stay narrow instead of swallowing each other.

import { handVector, letterPose, makeHand } from "@/lib/signPoses";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

function distance(a, b) {
  let total = 0;
  for (let i = 0; i < a.length; i += 1) total += (a[i] - b[i]) ** 2;
  return Math.sqrt(total);
}

const PROTOTYPES = ALPHABET.map((label) => ({
  label,
  vector: handVector(makeHand(letterPose(label))),
}));

const RADIUS = PROTOTYPES.map((proto) => {
  let nearest = Infinity;
  for (const other of PROTOTYPES) {
    if (other.label === proto.label) continue;
    nearest = Math.min(nearest, distance(proto.vector, other.vector));
  }
  // Half the gap to the closest lookalike, but never so narrow that a real hand
  // can never fall inside it.
  return Math.max(0.15, Math.min(0.5, nearest * 0.5));
});

export const LETTERS = ALPHABET;

/** One hand (21 landmarks) -> the closest letter, or null when nothing is close enough. */
export function matchLetter(points) {
  if (!points || points.length < 21) return null;
  const vector = handVector(points);

  let best = -1;
  let bestDistance = Infinity;
  let secondDistance = Infinity;
  PROTOTYPES.forEach((proto, index) => {
    const value = distance(vector, proto.vector);
    if (value < bestDistance) {
      secondDistance = bestDistance;
      bestDistance = value;
      best = index;
    } else if (value < secondDistance) {
      secondDistance = value;
    }
  });

  if (best < 0) return null;
  const radius = RADIUS[best];
  // Two letters that look alike must not be guessed between: a near tie is a "letter?".
  const ambiguous = secondDistance < bestDistance * 1.15;
  return {
    label: PROTOTYPES[best].label,
    distance: bestDistance,
    radius,
    confidence: Math.max(0, 1 - bestDistance / radius),
    rejected: bestDistance > radius || ambiguous,
  };
}