import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Hand, MessageSquare, TriangleAlert, Video } from "lucide-react";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { title: "SignBridge — a call both sides can read" },
      {
        name: "description",
        content:
          "Choose how you want to communicate, then start a call: on-camera signs become text, speech becomes signs performed by Nour.",
      },
    ],
  }),
  component: HomePage,
});

const MODES = [
  {
    id: "deaf",
    icon: Hand,
    title: "I sign",
    body: "The camera reads your hands, and Nour signs what the other person says.",
  },
  {
    id: "hearing",
    icon: MessageSquare,
    title: "I speak",
    body: "Your voice becomes captions, and their signs appear as text.",
  },
];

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

const STAGE_POINTS = [
  "Both cameras on one stage, like a normal video call.",
  "Nour sits in the bottom-left tile and signs what is said.",
  "Captions run along the bottom for whoever needs to read.",
];

function HomePage() {
  const navigate = useNavigate();
  const [role, setRole] = useState(null);
  const [joinCode, setJoinCode] = useState("");

  const remember = (value) => {
    try {
      if (value) window.localStorage.setItem("signbridge.role", value);
    } catch {
      /* the address bar still carries the choice */
    }
  };

  const startCall = () => {
    if (!role) return;
    remember(role);
    navigate({ to: "/call", search: { role } });
  };

  const joinCall = (event) => {
    event.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) return;
    remember(role);
    navigate({ to: "/call", search: { role: role ?? undefined, code } });
  };

  return (
    <div className="grid-backdrop">
      <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
        <header className="max-w-3xl">
          <p className="eyebrow">Two-way sign language call · AI + Languages</p>
          <h1 className="mt-3 text-3xl font-bold leading-[1.06] tracking-tight text-foreground sm:text-[46px]">
            A call where both sides can read each other.
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
            Captions alone only help the hearing side. SignBridge closes both directions in the browser: your hands become
            text, and their speech becomes signs performed by Nour.
          </p>
        </header>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <section aria-labelledby="mode-title" className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <h2 id="mode-title" className="font-heading text-xl font-bold text-foreground sm:text-2xl">
              How do you want to communicate?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Pick the side you are on. The call opens with the panels and the controls for it.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {MODES.map(({ id, icon: Icon, title, body }) => {
                const selected = role === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRole(id)}
                    aria-pressed={selected}
                    className={`rounded-2xl border p-4 text-left transition-colors ${
                      selected
                        ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                        : "border-border bg-secondary/40 hover:border-primary/50"
                    }`}
                  >
                    <span
                      className={`grid h-10 w-10 place-items-center rounded-xl ${
                        selected ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="mt-3 block font-heading text-base font-bold text-foreground">{title}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{body}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={startCall}
              disabled={!role}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:px-6"
            >
              Start a call
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <form onSubmit={joinCall} className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <label htmlFor="join-code" className="w-full text-xs font-medium text-muted-foreground sm:w-auto">
                Invited to a call?
              </label>
              <input
                id="join-code"
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase().slice(0, 6))}
                placeholder="ABC123"
                className="h-10 w-full max-w-[160px] rounded-xl border border-border bg-background px-3 font-mono text-sm uppercase tracking-[0.2em] text-foreground placeholder:text-muted-foreground/60"
              />
              <button
                type="submit"
                disabled={joinCode.trim().length !== 6}
                className="h-10 rounded-xl border border-border bg-secondary/60 px-4 text-sm font-semibold text-foreground disabled:opacity-45"
              >
                Join
              </button>
            </form>
          </section>

          <section aria-labelledby="stage-title" className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <h2 id="stage-title" className="font-heading text-lg font-bold text-foreground">
              What the call looks like
            </h2>
            <div className="mascot-stage mt-4 overflow-hidden rounded-2xl border border-border/70 p-3">
              <div className="relative flex h-[150px] items-end">
                <span className="absolute left-0 top-0 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5">
                  <Video className="h-4 w-4 text-white/60" aria-hidden="true" />
                </span>
                <span className="absolute right-0 top-0 w-[74px] rounded-md border border-white/20 bg-black/50 py-3 text-center text-[9px] font-semibold text-white">
                  you
                </span>
                <span className="absolute bottom-0 left-0 w-[92px] rounded-md border border-white/20 bg-[#2a170d] py-2 text-center text-[9px] font-semibold text-sign">
                  Nour
                </span>
                <span className="mb-1 ml-auto max-w-[62%] rounded-md bg-black/55 px-2 py-1 text-left text-[9px] leading-tight text-white">
                  captions run here
                </span>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
              {STAGE_POINTS.map((point) => (
                <li key={point} className="flex gap-2">
                  <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-sign" />
                  {point}
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
              Chrome or Edge, no installation, no account to join. Landmarks only, never video.
            </p>
          </section>
        </div>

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
          <Link
            to="/about"
            className="px-1 py-2.5 font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            How the AI works, and where it fails
          </Link>
        </div>
      </div>
    </div>
  );
}