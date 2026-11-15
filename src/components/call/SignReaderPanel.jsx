const MODES = [
  { id: "signs", label: "Signs" },
  { id: "spell", label: "Spell A–Z" },
];

export default function SignReaderPanel({ active, onToggle, hasCamera, status, readout, error, mode, onModeChange }) {
  const spelling = mode === "spell";
  const word = readout.label || (readout.rejected ? (spelling ? "letter?" : "sign?") : "—");

  const helper = !hasCamera
    ? "Start your camera first — nothing leaves this device."
    : status === "loading"
      ? "Loading the hand model…"
      : status === "error"
        ? error
        : spelling
          ? readout.rejected
            ? "This hand is between two letters, so we refuse to guess one."
            : readout.label
              ? "Held steady, so it joined the word being spelled."
              : "Form one letter at a time, palm to the camera, and hold it."
          : readout.rejected
            ? "This hand is between two letters, so we refuse to guess one."
            : readout.label
              ? readout.origin === "letter"
                ? "Letters build the word; a short pause sends it on."
                : "Held steady, so it went straight to the other person."
              : "Hold one hand up, palm or back towards the camera.";

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{spelling ? "Letter to text" : "Sign to text"}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {spelling ? "spell any word, read on this device" : "your hands, read on this device"}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          disabled={!hasCamera}
          className={`h-9 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors ${
            active
              ? "border-primary/60 bg-primary/20 text-foreground"
              : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {active ? "Stop reading" : spelling ? "Read my letters" : "Read my signs"}
        </button>
      </div>

      <div className="mt-3 flex gap-1 rounded-full border border-border bg-secondary/50 p-1">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onModeChange(item.id)}
            className={`h-7 flex-1 rounded-full text-[11px] font-semibold transition-colors ${
              mode === item.id ? "bg-primary/25 text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-border bg-secondary/50 px-4 py-4">
        <p className="eyebrow">{spelling ? "Now spelling" : "Now seeing"}</p>
        <p className="mt-1 font-heading text-3xl font-semibold tracking-tight text-foreground">{word}</p>
        {readout.origin === "learned" && (
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-sign">
            learned on this device
          </p>
        )}
        {readout.origin === "letter" && (
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-sign">fingerspelled</p>
        )}

        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border/70 pt-3 text-xs">
          <div>
            <dt className="text-muted-foreground">confidence</dt>
            <dd className="mt-0.5 font-mono text-foreground">{Math.round((readout.confidence || 0) * 100)}%</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">distance</dt>
            <dd className="mt-0.5 font-mono text-foreground">
              {readout.distance == null ? "—" : readout.distance.toFixed(2)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">hands</dt>
            <dd className="mt-0.5 font-mono text-foreground">{readout.hands}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{helper}</p>
      <p className="mt-2 border-l-2 border-sign/60 pl-3 text-xs leading-relaxed text-muted-foreground">
        {spelling
          ? "Spelling covers every word there is: form the letters one by one and they collect into a word. Letters that look alike are kept apart by a narrow acceptance radius, so an unclear hand shows"
          : "Every handshape is read: a sign taught on this device is spoken as a whole word, anything else is read letter by letter into a word. A hand that sits between two letters shows"}{" "}
        <span className="font-mono text-foreground">{spelling ? "letter?" : "sign?"}</span> instead of a wrong word.
      </p>
    </section>
  );
}