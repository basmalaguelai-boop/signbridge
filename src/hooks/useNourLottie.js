import { useEffect, useRef, useState } from "react";

// Resting hands are React-rendered. Lottie takes over only after it paints pixels.
export default function useNourLottie({ animationData, word, speed, onFinished }) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const settings = useRef({ speed, onFinished });
  const [paintedData, setPaintedData] = useState(null);

  useEffect(() => {
    settings.current = { speed, onFinished };
    playerRef.current?.setSpeed(Math.max(0.25, speed));
  }, [speed, onFinished]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !word) return undefined;
    let cancelled = false;
    let player;
    let observer;
    let painted = false;

    // Import only in the browser; each player owns a fresh, mutable copy.
    import("lottie-web").then(({ default: lottie }) => {
      if (cancelled) return;
      player = lottie.loadAnimation({
        container: host, renderer: "canvas", loop: false, autoplay: false,
        animationData: structuredClone(animationData),
        rendererSettings: { preserveAspectRatio: "xMidYMid meet", clearCanvas: true },
      });
      playerRef.current = player;
      player.setSpeed(Math.max(0.25, settings.current.speed));
      player.addEventListener("drawnFrame", () => {
        if (cancelled || painted || !player.isLoaded) return;
        const canvas = host.querySelector("canvas");
        if (!canvas?.width || !canvas.height) return;
        const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
        for (let index = 3; index < pixels.length; index += 4) {
          if (pixels[index] === 0) continue;
          painted = true;
          setPaintedData(animationData);
          break;
        }
      });
      player.addEventListener("DOMLoaded", () => player.play());
      player.addEventListener("complete", () => {
        if (!cancelled) settings.current.onFinished?.();
      });
      observer = new ResizeObserver(() => player.resize());
      observer.observe(host);
      if (player.isLoaded) player.play();
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      player?.destroy();
      playerRef.current = null;
      setPaintedData(null);
    };
  }, [animationData, word]);

  return { hostRef, painted: Boolean(word) && paintedData === animationData };
}