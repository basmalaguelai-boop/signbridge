# SignBridge ASL inference service

A deployable FastAPI + PyTorch service that turns **landmark windows** into
**ASL signs with timing and confidence**, for SignBridge's video calls.

It is the trained half of the system. The app itself cannot train or run a
neural network: it runs on Cloudflare Workers, with no GPU, no filesystem and no
Python. So the model lives here, behind one HTTP endpoint, and the app calls it.

> **Status, stated plainly.** This package is complete source you can deploy, and
> it contains no trained weights. `models/` is empty, so the service boots and
> reports `ready: false` with the reason. Recognition through it begins only
> after you run `training/prepare_datasets.py` and `training/train_islr.py` on
> licensed data. Nothing in this repository fabricates an accuracy number.

---

## 1. What it recognises, and how

The model reads **21 hand landmarks per hand, per frame** — the output of
MediaPipe, which the app already computes in the browser. No video and no
pixels reach the server, so a reading can never leak an image of the signer.

```
(T, 254) landmarks  ──►  3 × dilated Conv1d blocks        handshape and local motion
                    ──►  2-layer bidirectional GRU        movement over time
                    ──►  per-frame distribution           signs + CTC blank
                    ──►  CTC segmentation                  start, end, confidence
```

* **Static signs** — a held handshape: the model sees a plateau and names it.
* **Dynamic signs** — the GRU carries the trajectory, so a sign defined by its
  movement is recognised from the movement, not from one frame.
* **Two-handed signs** — both hands are in the vector, each with a presence flag,
  so a two-handed sign and a one-handed sign are different inputs.
* **Left-handed signers** — mirrored into right-handed space before inference.
* **Signing speed** — every window is resampled to 96 frames, so the same sign at
  two speeds is the same tensor.
* **Continuous signing** — the CTC blank is "no sign here". Runs of a non-blank
  class become a segment; a segment shorter than `ASL_MIN_SEGMENT_FRAMES` is a
  transition between signs and is dropped; a segment the model is unsure about
  is returned as `uncertain`, never silently smoothed into a sentence.
* **Fingerspelling** — a second head over the same encoder, decoded as a letter
  run so a spelled name arrives as a word.

## 2. API

All endpoints except `/health` require `Authorization: Bearer $ASL_API_KEY`.

### `GET /health`

```json
{ "ready": true, "model": "islr.pt", "vocabulary": 512, "fingerspelling": true, "device": "cpu", "reason": "" }
```

### `POST /v1/recognize`

```json
{
  "fps": 30,
  "dominance": "right",
  "context": ["earlier sentence"],
  "frames": [
    { "t": 1743020000, "l": [0.51, 0.42, -0.02, "…63 numbers"], "r": null }
  ]
}
```

`t` is milliseconds, `l` and `r` are 21 × (x, y, z) in MediaPipe's normalised
image space, and a missing hand is `null`.

```json
{
  "ready": true,
  "model": "islr.pt",
  "signs": [
    { "gloss": "HELLO", "confidence": 0.93, "start": 4, "end": 21, "uncertain": false },
    { "gloss": "NAME",  "confidence": 0.61, "start": 24, "end": 39, "uncertain": false }
  ],
  "fingerspelling": [],
  "unknown": 1,
  "latency_ms": 41
}
```

`unknown` counts segments the model refused to name. The app shows those as
"something was signed here that I could not read" — it does not guess.

### `WS /v1/stream`

Same frame objects, continuously: send `{ "frames": [...], "dominance": "right" }`,
receive the reading for the rolling window each time. Provisional by design; the
app decides when a sentence is complete.

## 3. Deploy

```bash
cd ml-backend
cp -r /path/to/trained/models ./models        # islr.pt + vocab.json (+ fingerspelling.pt)
docker build -t signbridge-asl .
docker run -p 8000:8000 -e ASL_API_KEY="$(openssl rand -hex 32)" signbridge-asl
curl localhost:8000/health
```

Any host that runs a container works (Fly.io, Render, Railway, a RunPod GPU pod,
your own VPS). CPU is enough: one 96-frame window is a few tens of milliseconds.

Then in Base44, **Settings → Secrets**:

| Secret | Value |
| --- | --- |
| `ASL_INFERENCE_URL` | `https://your-host/v1/recognize` |
| `ASL_INFERENCE_KEY` | the same `ASL_API_KEY` |

The app checks both on every call and shows the connection state on the
Recognition page. With them unset it keeps using its bundled on-device model and
says so.

### Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `ASL_API_KEY` | — | shared secret; the service refuses to serve without it |
| `ASL_MODEL_DIR` | `models` | where `islr.pt`, `vocab.json` live |
| `ASL_DEVICE` | `cpu` | `cuda` when you have a GPU |
| `ASL_MAX_FRAMES` | `120` | longest window accepted |
| `ASL_MIN_SEGMENT_FRAMES` | `3` | shorter runs are transitions, not signs |
| `ASL_UNCERTAIN_BELOW` | `0.55` | below this a sign is reported uncertain |
| `ASL_UNKNOWN_BELOW` | `0.30` | below this it is counted unknown and dropped |

## 4. Train

```bash
pip install -r requirements-train.txt

# 1. Ingest. Download each dataset yourself and accept its licence explicitly.
python training/prepare_datasets.py asl_citizen --root /data/asl-citizen --accept-license asl_citizen
python training/prepare_datasets.py wlasl       --root /data/wlasl       --accept-license wlasl

# 2. Train. Held-out split is by signer, never by clip.
python training/train_islr.py \
    --manifests data/manifests/asl_citizen.jsonl data/manifests/wlasl.jsonl \
    --epochs 40 --out models

# 3. Measure.
python training/evaluate.py --manifest data/manifests/asl_citizen.jsonl --model models --out reports
```

`train_islr.py` writes `models/islr.pt` (TorchScript), `models/vocab.json` and
`models/metrics.json`. `evaluate.py` writes per-sign recall, held-out top-1,
unknown rate and latency percentiles — and leaves `translation_bleu` null unless
you hand it predictions the running app actually produced.

## 5. Licences

Read [`licenses/datasets.md`](licenses/datasets.md). In short: **every dataset on
the list is research / non-commercial.** ASL Citizen, WLASL, ASL STEM Wiki and
the Google Fingerspelling competition forbid redistribution and commercial use;
How2Sign and ASL-LEX are CC BY-NC 4.0; OpenASL's annotations are CC BY 4.0 but its
videos are not redistributable. The ingestion script will not touch a dataset
until you pass `--accept-license <id>`, and it records what you accepted.

For a commercial product you need permission from each rights holder, or a
dataset licensed for it. Do not assume the weights are free to sell because the
code is.

## 6. What is still missing

* **Weights.** None are included. Training is your step, on data you have the
  right to use.
* **Continuous → English end to end.** A gloss sequence becomes English through
  the app's language layer. An end-to-end video→English model (the How2Sign /
  OpenASL line of work) is not trained here; those datasets carry transcripts
  but no glosses, so they cannot train the CTC aligner above.
* **Facial grammar.** Landmarks for face and pose are extracted and stored by
  the ingestion script, but the current sign model reads the hands only.
  Questions, negation and role shift carried by the face are therefore resolved
  in the language layer, from glosses — not from the image.
* **Left-handed signers beyond mirroring**, regional variation, and signer
  adaptation are not evaluated.
* **Clinical or emergency use.** Not supported and not claimed.
