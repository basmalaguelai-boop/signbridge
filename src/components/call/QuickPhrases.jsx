import { useState } from "react";
import { PHRASE_GROUPS } from "@/lib/phrases";

export default function QuickPhrases({ onSay }) {
  const [groupId, setGroupId] = useState(PHRASE_GROUPS[0].id);
  const group = PHRASE_GROUPS.find((item) => item.id === groupId) || PHRASE_GROUPS[0];

  return (
    <div className="mt-4 border-t border-border/70 pt-3">
      <div className="flex flex-wrap gap-1.5">
        {PHRASE_GROUPS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setGroupId(item.id)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              item.id === group.id
                ? "border-sign/60 bg-sign/15 text-white"
                : "border-border bg-white/[0.03] text-muted-foreground hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {group.phrases.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => onSay(phrase)}
            className="rounded-lg border border-border bg-black/25 px-2.5 py-1.5 text-left text-xs text-white transition-colors hover:border-sign/50 hover:bg-sign/10"
          >
            {phrase}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground/80">One tap sends the whole line to both sides.</p>
    </div>
  );
}