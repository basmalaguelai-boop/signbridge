import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Hand, MessageSquare } from "lucide-react";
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

function HomePage() {
  const navigate = useNavigate();

  const startCall = (role) => {
    try {
      window.localStorage.setItem("signbridge.role", role);
    } catch {
      /* the address bar still carries the choice */
    }
    navigate({ to: "/call", search: { role } });
  };

  return (
    <div className="grid-backdrop min-h-[calc(100vh-64px)]">
      <div className="mx-auto flex w-full max-w-[860px] flex-col items-center px-4 py-12 text-center sm:px-6 lg:py-20">
        <SignBridgeMark className="h-12 w-12" />

        <p className="eyebrow mt-5">AI + Languages</p>
        <h1 className="mt-3 text-5xl font-extrabold leading-[1.02] tracking-tight text-foreground sm:text-[68px]">
          SignBridge
        </h1>
        <p className="mt-2 font-heading text-lg font-semibold text-primary sm:text-xl">
          Two-way sign language calls for deaf and hearing people
        </p>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
          A call where both sides can read each other: your hands become text, and their speech becomes signs
          performed by Nour.
        </p>

        <div className="mt-9 grid w-full gap-3 sm:grid-cols-2">
          {MODES.map(({ id, icon: Icon, title, body }) => (
            <button
              key={id}
              type="button"
              onClick={() => startCall(id)}
              className="group rounded-3xl border border-border bg-card p-5 text-left transition-colors hover:border-primary/60 hover:bg-primary/5 sm:p-6"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-4 block font-heading text-lg font-bold text-foreground">
                {title}
              </span>
              <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">{body}</span>
            </button>
          ))}
        </div>

        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          Chrome or Edge, no installation, no account to join. Landmarks only, never video.
        </p>
      </div>
    </div>
  );
}