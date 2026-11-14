export default function SignReaderPanel({ active, onToggle, hasCamera, status, readout, error }) {
  const word = readout.label || (readout.rejected ? "sign?" : "—");
  const helper = !hasCamera
    ? "Start your camera first — nothing leaves this device."
    : status === "loading"
      ? "Loading the hand model…"
      : status === "error"
        ? error
        : readout.rejected
          ? "The nearest sign the model knows is too far away, so we refuse to guess."
          : readout.label
            ? "Held for 8 of the last 12 frames, so it joined the sentence you are building."
            : "Hold one hand up, palm or back towards the camera.";

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Sign to text</h2>
          <p className="mt-1 text-xs text-muted-foreground">your hands, read on this device</p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          disabled={!hasCamera}
          className={`h-9 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors ${
            active
              ? "border-primary/60 bg-primary/20 text-white"
              : "border-border bg-white/[0.03] text-muted-foreground hover:text-white"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {active ? "Stop reading" : "Read my signs"}
        </button>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-black/25 px-4 py-4">
        <p className="eyebrow">Now seeing</p>
        <p className="mt-1 font-heading text-3xl font-semibold tracking-tight text-white">{word}</p>
        {readout.origin === "learned" && (
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-sign">
            learned on this device
          </p>
        )}

        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border/70 pt-3 text-xs">
          <div>
            <dt className="text-muted-foreground">confidence</dt>
            <dd className="mt-0.5 font-mono text-white">{Math.round((readout.confidence || 0) * 100)}%</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">distance</dt>
            <dd className="mt-0.5 font-mono text-white">
              {readout.distance == null ? "—" : readout.distance.toFixed(2)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">hands</dt>
            <dd className="mt-0.5 font-mono text-white">{readout.hands}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{helper}</p>
      <p className="mt-2 border-l-2 border-sign/60 pl-3 text-xs leading-relaxed text-muted-foreground">
        The classifier is over-confident on signs it has never seen. Distance to the nearest learned sign is what
        protects us, so an unknown hand shows <span className="font-mono text-white">sign?</span> instead of a wrong
        word.
      </p>
    </section>
  );
}