import { useMemo } from "react";
import NourStill from "@/components/sign/NourStill";
import useNourLottie from "@/hooks/useNourLottie";
import { buildSignAnimation } from "@/lib/lottieSigns";
import { cn } from "@/lib/utils";

export default function NourMascot({ word = "", speed = 1, onFinished, className = "" }) {
  const animationData = useMemo(() => buildSignAnimation(word), [word]);
  const { hostRef, painted } = useNourLottie({ animationData, word, speed, onFinished });

  return (
    <div role="img"
      aria-label={word ? `Nour's hands sign ${word}` : "Nour's signing hands at rest"}
      className={cn("relative h-full w-full", className)}>
      <div className={cn("absolute inset-0", painted && "invisible")}>
        <NourStill animationData={animationData} />
      </div>
      <div ref={hostRef} aria-hidden="true" className="absolute inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full" />
    </div>
  );
}