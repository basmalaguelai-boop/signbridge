import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Video } from "lucide-react";
import SignBridgeMark from "@/components/SignBridgeMark";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { title: "SignBridge — a call both sides can read" },
      {
        name: "description",
        content:
          "Two-way sign language calls: on-camera signs become text, speech becomes signs performed by Nour.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="grid-backdrop min-h-[calc(100vh-64px)]">
      <div className="mx-auto flex w-full max-w-[720px] flex-col items-center px-4 py-16 text-center sm:px-6 lg:py-24">
        <SignBridgeMark className="h-14 w-14" />

        <h1 className="mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight text-foreground sm:text-[64px]">
          SignBridge
        </h1>
        <p className="mt-3 font-heading text-lg font-semibold text-primary sm:text-xl">
          Two-way sign language calls for deaf and hearing people
        </p>
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground sm:text-base">
          Your hands become text, and their speech becomes signs performed by Nour. No installation, no account to join.
        </p>

        <button
          type="button"
          onClick={() => navigate({ to: "/call" })}
          className="mt-8 flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-heading text-base font-bold text-primary-foreground transition-transform hover:-translate-y-0.5"
        >
          <Video className="h-5 w-5" aria-hidden="true" />
          Start a call
        </button>

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Chrome or Edge · landmarks only, never video
        </p>
      </div>
    </div>
  );
}