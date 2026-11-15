import { createFileRoute } from "@tanstack/react-router";
import CallExperience from "@/components/call/CallExperience";

export const Route = createFileRoute("/_site/join/$code")({
  head: () => ({
    meta: [
      { title: "Joining a SignBridge call" },
      { name: "description", content: "Join a SignBridge call with the six-character room code you were given." },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const { code } = Route.useParams();

  return (
    <div className="grid-backdrop">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <header>
          <p className="eyebrow">Room {code}</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">Joining the call</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Allow camera and microphone when the browser asks. No account is needed to join.
          </p>
        </header>

        <section aria-label="Call" className="mt-6 rounded-3xl border border-border bg-card/50 p-3 sm:p-4">
          <CallExperience initialCode={code} />
        </section>
      </div>
    </div>
  );
}