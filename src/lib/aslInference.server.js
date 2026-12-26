// The recognition backend contract.
//
// SignBridge does not train models on Base44. A trained temporal model (and the
// dataset pipeline that produces it) runs outside the app and is reached through
// one HTTP endpoint. Until that endpoint is configured, the app says so instead
// of pretending to recognise more than its bundled model does.

import { secrets } from "base44:runtime";

export function backendStatus() {
  const url = secrets.get("ASL_INFERENCE_URL");
  let host = null;
  if (url) {
    try {
      host = new URL(url).host;
    } catch {
      host = "invalid URL";
    }
  }
  return {
    configured: Boolean(url),
    url: host,
    expectedContract: {
      method: "POST",
      body: { landmarks: "84 numbers per frame, newest last", frames: "number", dominance: "left | right" },
      response: { gloss: "string", confidence: "0..1", alternatives: "array of {gloss, confidence}" },
    },
  };
}

/** Calls the external model. Returns null when no backend is connected. */
export async function runExternalInference({ landmarks, frames, dominance }) {
  const url = secrets.get("ASL_INFERENCE_URL");
  if (!url) return null;
  const key = secrets.get("ASL_INFERENCE_KEY");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(key ? { authorization: `Bearer ${key}` } : {}),
    },
    body: JSON.stringify({ landmarks, frames, dominance }),
  });
  if (!response.ok) throw new Error(`The inference backend answered ${response.status}.`);
  const body = await response.json();
  return {
    gloss: String(body.gloss || "").slice(0, 60),
    confidence: Math.max(0, Math.min(1, Number(body.confidence) || 0)),
    alternatives: Array.isArray(body.alternatives) ? body.alternatives.slice(0, 4) : [],
  };
}