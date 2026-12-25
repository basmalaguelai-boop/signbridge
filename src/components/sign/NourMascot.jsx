import { useEffect, useRef } from "react";
import lottie from "lottie-web";
import { buildSignAnimation } from "@/lib/lottieSigns";
import { cn } from "@/lib/utils";

// Nour signs with Lottie: the word is turned into Lottie animation data and the
// player runs it. A new word is a new animation, and the signing-speed slider is
// the player's own speed, so a gesture always finishes at the pace it started.
export default function NourMascot({ word = "", speed = 1, onFinished, className = "" }) {
  const hostRef = useRef(null);
  const animationRef = useRef(null);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const animation = lottie.loadAnimation({
      container: host,
      renderer: "svg",
      loop: false,
      autoplay: false,
      animationData: buildSignAnimation(word),
    });

    animationRef.current = animation;
    animation.setSpeed(Math.max(0.25, speed));

    // The player only holds a drawable frame once the animation is loaded, so the
    // first pose — and the first word — wait for that instead of being dropped.
    const start = () => {
      if (word) animation.play();
      else animation.goToAndStop(0, true);
    };
    animation.addEventListener("DOMLoaded", start);
    animation.addEventListener("complete", () => {
      if (word) onFinishedRef.current?.();
    });
    if (animation.isLoaded) start();

    return () => {
      animation.destroy();
      animationRef.current = null;
    };
    // `speed` is applied below: changing the pace must not restart the gesture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word]);

  useEffect(() => {
    animationRef.current?.setSpeed(Math.max(0.25, speed));
  }, [speed]);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={word ? `Nour's hands sign ${word}` : "Nour's signing hands at rest"}
      className={cn("h-full w-full [&>svg]:h-full [&>svg]:w-full", className)}
    />
  );
}