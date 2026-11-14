import { createFileRoute } from "@tanstack/react-router";
import { Hand, MessageSquare, TriangleAlert } from "lucide-react";
import VideoTile from "@/components/call/VideoTile";
import CaptionStrip from "@/components/call/CaptionStrip";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { title: "SignBridge — a call both sides can read" },
      {
        name: "description",
        content: "On-camera signs become text for the hearing side, speech becomes signs for the deaf side. A small, honest prototype.",
      },
    ],
  }),
  component: CallPage,
});

// Sample captions shown before a call starts, clearly labelled as samples.
const SAMPLE_LINES = [
  { id: "s1", source: "sign", text: "HELLO" },
  { id: "s2", source: "speech", text: "Hi! Ready for the lecture?" },
];

const LIMITS = [
  { icon: Hand, title: "13 signs, not a language", body: "The vocabulary is a small set of signs. Real sign language has grammar, space, and facial expression." },
  { icon: MessageSquare, title: "No grammar, no face", body: "We read hand landmarks only. Sentence order and non-manual signals are lost." },
  { icon: TriangleAlert, title: "Nour is a stand-in", body: "The mascot replays recorded landmarks. She is not a human signer and replaces nobody." },
];

function CallPage() {
  return (
    <div className="grid-backdrop">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <header className="max-w-3xl">
          <p className="eyebrow">Two-way sign language call</p>
          <h1 className="mt-4 text-3xl font-semibold leading-[1.1] text-white sm:text-5xl">
            A call where both sides can read each other.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Captions alone only help the hearing side. SignBridge closes both directions in the browser: your hands become
            text, and the other person's speech becomes signs performed by Nour.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {["Chrome or Edge", "No installation", "No account to join a call", "Landmarks only, never video"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {item}
              </li>
            ))}
          </ul>
        </header>

        <section aria-label="Call" className="mt-8 rounded-3xl border border-border bg-card/60 p-3 sm:p-5">
          <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-5">
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <VideoTile label="You" hint="Camera off — start your camera to appear here." statusLabel="Idle" />
                <VideoTile label="The other person" hint="Waiting for someone to join with your room code." />
              </div>
              <CaptionStrip lines={SAMPLE_LINES} emptyText="Captions appear here as soon as someone signs or speaks." />
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl border border-border bg-card p-5">
                <h2 className="eyebrow">Start a call</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Create a room, share the code, and both cameras connect directly. Peer-to-peer, no server in the middle.
                </p>
                <div className="mt-5 grid gap-2">
                  <button className="h-11 rounded-xl bg-primary text-sm font-semibold text-primary-foreground">Create a call</button>
                  <button className="h-11 rounded-xl border border-border bg-white/[0.03] text-sm font-semibold text-white">Start camera</button>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <h2 className="eyebrow">Join with a code</h2>
                <div className="mt-3 flex gap-2">
                  <input
                    aria-label="Room code"
                    placeholder="ABC123"
                    className="h-11 w-full rounded-xl border border-border bg-black/30 px-3 font-mono text-sm uppercase tracking-[0.2em] text-white placeholder:text-muted-foreground/60"
                  />
                  <button className="h-11 shrink-0 rounded-xl border border-border bg-white/[0.03] px-4 text-sm font-semibold text-white">Join</button>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">No account needed to join a call.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          {LIMITS.map(({ icon: Icon, title, body }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-5">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-white/[0.03]">
                <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}