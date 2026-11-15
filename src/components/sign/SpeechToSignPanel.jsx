import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send } from "lucide-react";
import NourMascot from "@/components/sign/NourMascot";
import { startListening } from "@/lib/speech";
import { framesForWord } from "@/lib/signPoses";

export default function SpeechToSignPanel({ onCaption, incoming }) {
  const [speed, setSpeed] = useState(1);
  const [queue, setQueue] = useState([]);
  const [current, setCurrent] = useState("");
  const [typed, setTyped] = useState("");
  const [partial, setPartial] = useState("");
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.stop(), []);

  const enqueue = (text) => {
    const words = (text || "").toUpperCase().split(/[^A-Z]+/).filter(Boolean);
    if (words.length === 0) return;
    setQueue((previous) => [...previous, ...words]);
  };

  const handleFinal = (text) => {
    setPartial("");
    onCaption?.(text, "speech");
    enqueue(text);
  };

  const toggleListening = () => {
    if (listening) {
      controllerRef.current?.stop();
      controllerRef.current = null;
      setListening(false);
      return;
    }
    setNotice("");
    const controller = startListening({
      onFinal: handleFinal,
      onPartial: setPartial,
      onNotice: (message) => {
        setNotice(message);
        setListening(false);
      },
    });
    if (controller) {
      controllerRef.current = controller;
      setListening(true);
    }
  };

  useEffect(() => {
    if (current || queue.length === 0) return;
    setCurrent(queue[0]);
    setQueue((previous) => previous.slice(1));
  }, [current, queue]);

  // Words the other person said are signed here, at this side's chosen speed.
  useEffect(() => {
    if (!incoming?.text) return;
    const words = incoming.text.toUpperCase().split(/[^A-Z]+/).filter(Boolean);
    if (words.length > 0) setQueue((previous) => [...previous, ...words]);
  }, [incoming]);

  const submitTyped = (event) => {
    event.preventDefault();
    const text = typed.trim();
    if (!text) return;
    onCaption?.(text, "speech");
    enqueue(text);
    setTyped("");
  };

  const plan = framesForWord(current);

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Speech to sign</h2>
          <p className="mt-1 text-xs text-muted-foreground">what is heard on this call, signed by Nour</p>
        </div>
        <button
          type="button"
          onClick={toggleListening}
          className={`flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors ${
            listening
              ? "border-sign/60 bg-sign/15 text-foreground"
              : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"
          }`}
        >
          {listening ? <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Mic className="h-3.5 w-3.5" aria-hidden="true" />}
          {listening ? "Stop" : "Listen"}
        </button>
      </div>

      <div className="mascot-stage mt-4 overflow-hidden rounded-2xl border border-border/80">
        <div className="h-[330px]">
          <NourMascot word={current} speed={speed} onFinished={() => setCurrent("")} />
        </div>
      </div>

      <div className="mt-3 flex min-h-[22px] flex-wrap items-center gap-2 text-xs">
        {current ? (
          <>
            <span className="rounded-full border border-sign/50 bg-sign/15 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-sign">
              signing {current}
            </span>
            {plan.fingerspelled && (
              <span className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground">
                (fingerspelled)
              </span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">
            {partial ? `hearing: ${partial}` : "Waiting for a word."}
          </span>
        )}
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between">
          <label htmlFor="sign-speed" className="text-xs font-medium text-muted-foreground">
            Signing speed
          </label>
          <span className="font-mono text-xs text-foreground">{speed.toFixed(2)}×</span>
        </div>
        <input
          id="sign-speed"
          type="range"
          min="0.5"
          max="2"
          step="0.25"
          value={speed}
          onChange={(event) => setSpeed(Number(event.target.value))}
          className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-foreground/15 accent-[#f5a623]"
        />
        <div className="mt-1 flex justify-between font-mono text-[10px] text-muted-foreground/70">
          <span>0.5×</span>
          <span>2×</span>
        </div>
      </div>

      <form onSubmit={submitTyped} className="mt-4">
        <label htmlFor="spoken-word" className="text-xs font-medium text-muted-foreground">
          Or type it here
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="spoken-word"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="Hello, how are you?"
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60"
          />
          <button
            type="submit"
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-sign px-3 text-sm font-semibold text-sign-foreground"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Sign it
          </button>
        </div>
      </form>

      {notice && <p className="mt-3 text-xs leading-relaxed text-sign">{notice}</p>}
    </section>
  );
}