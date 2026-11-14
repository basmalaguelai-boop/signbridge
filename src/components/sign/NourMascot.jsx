import { useEffect, useMemo, useRef, useState } from "react";
import drawNour from "@/lib/mascot";
import { framesForWord } from "@/lib/signPoses";
import { cn } from "@/lib/utils";

export default function NourMascot({ word = "", speed = 1, onFinished, className = "" }) {
  const canvasRef = useRef(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const plan = useMemo(() => framesForWord(word), [word]);

  const planRef = useRef(plan);
  const wordRef = useRef(word);
  const frameRef = useRef(0);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    planRef.current = plan;
  }, [plan]);
  useEffect(() => {
    wordRef.current = word;
  }, [word]);
  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);
  useEffect(() => {
    frameRef.current = frameIndex;
  }, [frameIndex]);

  // One permanent draw loop: idle bob, blink and the current sign frame.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let animationFrame = 0;

    const draw = (time) => {
      animationFrame = requestAnimationFrame(draw);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(rect.width * dpr);
      const height = Math.round(rect.height * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const context = canvas.getContext("2d");
      if (!context) return;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const frames = planRef.current.frames;
      const frame = frames[Math.min(frameRef.current, frames.length - 1)] || {};

      drawNour(context, rect.width, rect.height, {
        right: frame.right,
        left: frame.left,
        letter: frame.letter,
        motion: frame.motion,
        word: wordRef.current,
        speaking: Boolean(wordRef.current),
        time,
      });
    };

    animationFrame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  // Step through the frames of the current word at the chosen speed.
  useEffect(() => {
    setFrameIndex(0);
    frameRef.current = 0;
    if (!word || plan.frames.length < 2) return undefined;

    let index = 0;
    const hold = 360 / Math.max(0.25, speed);
    const timer = setInterval(() => {
      index += 1;
      if (index >= plan.frames.length) {
        clearInterval(timer);
        setFrameIndex(plan.frames.length - 1);
        onFinishedRef.current?.();
        return;
      }
      setFrameIndex(index);
    }, hold);

    return () => clearInterval(timer);
  }, [word, speed, plan]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={word ? `Nour signs ${word}` : "Nour, the SignBridge mascot, resting"}
      className={cn("h-full w-full", className)}
    />
  );
}