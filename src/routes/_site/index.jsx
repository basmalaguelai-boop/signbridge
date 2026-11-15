import { createFileRoute, Link } from "@tanstack/react-router";
import { Hand, MessageSquare, TriangleAlert } from "lucide-react";
import CallExperience from "@/components/call/CallExperience";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { title: "SignBridge — a call both sides can read" },
      {
        name: "description",
        content:
          "On-camera signs become text for the hearing side, speech becomes signs for the deaf side. A small, honestly labelled prototype.",
      },
    ],
  }),
  component: CallPage,
});

const LIMITS = [
  {
    icon: Hand,
    title: "Every word, one letter at a time",
    body: "The camera reads 13 whole signs and the whole alphabet, so any word can be spelled letter by letter — and Nour signs a dictionary of everyday words, spelling whatever is outside it. Spelling is slow, and none of this is a full sign language.",
  },
  {
    icon: MessageSquare,
    title: "No grammar, no face",
    body: "We read hand landmarks only. Word order, questions, tone and non-manual signals are lost between the two directions.",
  },
  {
    icon: TriangleAlert,
    title: "Nour is a stand-in",
    body: "The mascot replays recorded landmark frames. She is not a human signer and she replaces nobody.",
  },
];

function CallPage() {
  return (
    <div className="grid-backdrop">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <header className="max-w-3xl">
          <p className="eyebrow">Two-way sign language call · AI + Languages</p>
          <h1 className="mt-3 text-3xl font-bold leading-[1.06] tracking-tight text-foreground sm:text-[46px]">
            A call where both sides can read each other.
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
            Captions alone only help the hearing side. SignBridge closes both directions in the browser: your hands become
            text, and their speech becomes signs performed by Nour.
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
            {["Chrome or Edge", "No installation", "No account to join a call", "Landmarks only, never video"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sign" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </header>

        <section aria-label="Call" className="mt-7 rounded-3xl border border-border bg-card/50 p-3 sm:p-4">
          <CallExperience />
        </section>

        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          {LIMITS.map(({ icon: Icon, title, body }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-5">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-secondary/60">
                <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-sm font-semibold text-foreground">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </article>
          ))}
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
          <Link
            to="/vocabulary"
            className="rounded-xl border border-border bg-secondary/60 px-4 py-2.5 font-semibold text-foreground"
          >
            See the vocabulary
          </Link>
          <Link to="/about" className="px-1 py-2.5 font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            How the AI works, and where it fails
          </Link>
        </div>
      </div>
    </div>
  );
}