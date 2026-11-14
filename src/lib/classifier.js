// Hand-sign classifier, run by hand in JavaScript — no Python, no backend.
//
//   p = softmax((x - mean) / std @ W + b)
//
// Softmax alone is dangerously confident on signs it has never seen, so we also
// measure the distance from the input to the nearest sign the model actually
// learned. Above `reject_distance` we show "sign?" instead of guessing.

let cachedModel = null;

export async function loadModel() {
  if (cachedModel) return cachedModel;
  const response = await fetch("/models/model.json", { cache: "no-store" });
  if (!response.ok) throw new Error("model.json could not be loaded");
  const model = await response.json();
  cachedModel = model;
  return model;
}

function softmax(logits) {
  const max = Math.max(...logits);
  const exps = logits.map((value) => Math.exp(value - max));
  const total = exps.reduce((sum, value) => sum + value, 0) || 1;
  return exps.map((value) => value / total);
}

export function classify(vector, model) {
  const size = model.mean.length;
  const standardised = new Array(size);
  for (let i = 0; i < size; i += 1) {
    standardised[i] = (vector[i] - model.mean[i]) / (model.std[i] || 1);
  }

  const logits = model.W.map((row, index) => {
    let sum = model.b?.[index] || 0;
    for (let i = 0; i < size; i += 1) sum += standardised[i] * row[i];
    return sum;
  });

  const probabilities = softmax(logits);
  let best = 0;
  for (let i = 1; i < probabilities.length; i += 1) {
    if (probabilities[i] > probabilities[best]) best = i;
  }

  let distance = Infinity;
  for (const prototype of model.prototypes) {
    let total = 0;
    for (let i = 0; i < size; i += 1) {
      const diff = standardised[i] - prototype[i];
      total += diff * diff;
    }
    distance = Math.min(distance, Math.sqrt(total));
  }

  const rejected = distance > model.reject_distance;

  return {
    label: rejected ? null : model.labels[best],
    guess: model.labels[best],
    confidence: probabilities[best],
    distance,
    rejected,
  };
}

/** Frames vote: a word is only written when `needed` of the last `size` frames agree. */
export class SignVote {
  constructor({ size = 12, needed = 8, cooldownMs = 2500 } = {}) {
    this.size = size;
    this.needed = needed;
    this.cooldownMs = cooldownMs;
    this.window = [];
    this.lastLabel = null;
    this.lastAt = 0;
  }

  push(label) {
    this.window.push(label);
    if (this.window.length > this.size) this.window.shift();
    if (!label) return null;

    const agreements = this.window.filter((value) => value === label).length;
    if (agreements < this.needed) return null;

    const now = Date.now();
    if (this.lastLabel === label && now - this.lastAt < this.cooldownMs) return null;

    this.lastLabel = label;
    this.lastAt = now;
    return label;
  }
}