import { createFileRoute } from "@tanstack/react-router";
import CallExperience from "@/components/call/CallExperience";

export const Route = createFileRoute("/")({
  ssr: false,
  validateSearch: (search) => {
    const role = search.role === "deaf" || search.role === "hearing" ? search.role : undefined;
    const raw = typeof search.code === "string" ? search.code.trim().toUpperCase().slice(0, 6) : "";
    return { role, code: raw || undefined };
  },
  head: () => ({
    meta: [
      { title: "SignBridge — a two-way sign language call" },
      {
        name: "description",
        content: "On-camera signs become text, speech becomes signs. A small, honest vocabulary — not a sign language interpreter.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { role, code } = Route.useSearch();
  return <CallExperience initialRole={role ?? null} initialCode={code ?? ""} />;
}