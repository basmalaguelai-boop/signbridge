import { useEffect, useRef, useState } from "react";
import { loadHandLandmarker, splitHands, drawOverlay } from "@/lib/mediapipe";
import { classify, loadModel, SignVote } from "@/lib/classifier";
import { buildVector } from "@/lib/signPoses";
import { matchLetter } from "@/lib/letters";

const EMPTY_READOUT = { label: null, guess: null, confidence: 0, distance: null, rejected: false, hands: 0 };

export default function useSignRecognition({ videoRef, overlayRef, active, onWord, mode = "signs" }) {
  const [status, setStatus] = useState("idle"); // idle | loading | reading | error
  const [readout, setReadout] = useState(EMPTY_READOUT);
  const [error, setError] = useState("");
  const onWordRef = useRef(onWord);
  // The last hand read off this video, so it can be taught as a letter.
  const handRef = useRef(null);

  useEffect(() => {
    onWordRef.current = onWord;
  }, [onWord]);

  useEffect(() => {
    if (!active) {
      setStatus("idle");
      setReadout(EMPTY_READOUT);
      return undefined;
    }

    let cancelled = false;
    let animationFrame = 0;
    let lastRun = 0;
    let lastPublish = 0;
    let lastLabel = null;
    const spelling = mode === "spell";
    // A handshape is confirmed over a short window, whether it turns out to be a
    // learned sign or a letter of a spelled word.
    const votes = new SignVote({ size: 8, needed: 5, cooldownMs: 1100 });

    setStatus("loading");
    setError("");

    const run = async () => {
      let landmarker;
      let model;
      try {
        [landmarker, model] = await Promise.all([loadHandLandmarker(), loadModel()]);
      } catch (loadError) {
        if (!cancelled) {
          setStatus("error");
          setError(loadError?.message || "The hand model could not load.");
        }
        return;
      }
      if (cancelled) return;
      setStatus("reading");

      const loop = () => {
        if (cancelled) return;
        animationFrame = requestAnimationFrame(loop);

        const video = videoRef.current;
        if (!video || video.readyState < 2 || !video.videoWidth) return;

        const now = performance.now();
        if (now - lastRun < 60) return;
        lastRun = now;

        let result;
        try {
          result = landmarker.detectForVideo(video, now);
        } catch {
          return;
        }

        const { right, left } = splitHands(result);
        handRef.current = right || left || null;
        drawOverlay(overlayRef?.current, video, [right, left]);

        if (!right && !left) {
          votes.push(null);
          if (now - lastPublish > 250) {
            lastPublish = now;
            lastLabel = null;
            setReadout(EMPTY_READOUT);
          }
          return;
        }

        let outcome;
        if (spelling) {
          outcome = letterOutcome(matchLetter(right || left));
        } else {
          outcome = classify(buildVector(right, left), model);
          // A hand that is none of the bundled signs may still be a letter: read
          // it rather than throwing the shape away.
          if (outcome.rejected) {
            const spelled = matchLetter(right || left);
            if (spelled && !spelled.rejected) outcome = letterOutcome(spelled);
          }
        }
        const word = votes.push(outcome.label);

        if (outcome.label !== lastLabel || now - lastPublish > 220) {
          lastLabel = outcome.label;
          lastPublish = now;
          setReadout({
            label: outcome.label,
            guess: outcome.guess,
            confidence: outcome.confidence,
            distance: outcome.distance,
            rejected: outcome.rejected,
            origin: outcome.origin,
            hands: (right ? 1 : 0) + (left ? 1 : 0),
          });
        }

        if (word) onWordRef.current?.(word);
      };

      animationFrame = requestAnimationFrame(loop);
    };

    run();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrame);
    };
  }, [active, videoRef, overlayRef, mode]);

  return { status, readout, error, handRef };
}

function letterOutcome(match) {
  if (!match) {
    return { label: null, guess: null, confidence: 0, distance: null, rejected: true, origin: null };
  }
  return {
    label: match.rejected ? null : match.label,
    guess: match.label,
    confidence: match.confidence,
    distance: match.distance,
    rejected: match.rejected,
    origin: match.rejected ? null : "letter",
  };
}