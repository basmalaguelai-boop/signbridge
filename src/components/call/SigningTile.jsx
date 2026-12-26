import NourMascot from "@/components/sign/NourMascot";

// Nour as a participant: her own small tile at the bottom left of the stage.
export default function SigningTile({ word = "", speed = 1, onFinished }) {
  return (
    <div className="absolute bottom-3 left-3 w-[180px] overflow-hidden rounded-2xl border border-white/15 bg-[#2a170d] shadow-xl sm:w-[222px]">
      <div className="h-[150px] sm:h-[186px]">
        <NourMascot word={word} speed={speed} onFinished={onFinished} />
      </div>
      <div className="flex items-center justify-between gap-2 bg-black/45 px-2 py-1.5">
        <span className="text-[11px] font-semibold text-white">Nour</span>
        <span className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-sign">
          {word ? `signing ${word}` : "ready"}
        </span>
      </div>
    </div>
  );
}