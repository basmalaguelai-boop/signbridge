import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { loadModel } from "@/lib/classifier";
import SignTable from "@/components/vocabulary/SignTable";
import AddSignRecorder from "@/components/vocabulary/AddSignRecorder";

export const Route = createFileRoute("/_site/vocabulary")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Vocabulary — the 13 signs SignBridge knows" },
      { name: "description", content: "Every sign the model knows, its measured accuracy, and how to record a new one." },
    ],
  }),
  component: VocabularyPage,
});

function VocabularyPage() {
  const { user, isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();

  const [model, setModel] = useState(null);
  const [modelError, setModelError] = useState("");
  const [takesByLabel, setTakesByLabel] = useState({});
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let alive = true;
    loadModel()
      .then((loaded) => {
        if (alive) setModel(loaded);
      })
      .catch((error) => {
        if (alive) setModelError(error?.message || "model.json could not be loaded.");
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    base44.entities.SignTake.aggregate({ groupBy: "label" })
      .then((result) => {
        if (!alive) return;
        const counts = {};
        (result?.rows || []).forEach((row) => {
          counts[row.label] = row.count || 0;
        });
        setTakesByLabel(counts);
      })
      .catch(() => {
        /* the table still works without take counts */
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  const labels = model?.labels || [];
  const accuracyByLabel = {};
  (model?.accuracy || []).forEach((entry) => {
    if (entry?.accuracy != null) accuracyByLabel[entry.label] = entry.accuracy;
  });

  const untrained = Object.keys(takesByLabel).filter((label) => !labels.includes(label));

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header>
        <p className="eyebrow">Vocabulary</p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-[40px]">
          {labels.length || 13} signs, and how sure we are about each one.
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          Every sign the classifier knows, with the accuracy measured in the notebook. Adding a sign records your hand
          landmarks; it starts working only after the model is retrained.
        </p>
      </header>

      <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/[0.06] p-4 text-sm leading-relaxed text-amber-100/90">
        The model shipped with this build is a starter: its weights come from hand-authored hand shapes, not from
        recordings. So there is no held-out accuracy to show yet, and every row reads “not measured”. Replacing
        <span className="font-mono text-xs text-white"> model.json </span>
        with the notebook export fills this table in.
      </div>

      {modelError && (
        <p className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-white">
          {modelError}
        </p>
      )}

      <div className="mt-6">
        <SignTable labels={labels} takesByLabel={takesByLabel} accuracyByLabel={accuracyByLabel} />
      </div>

      {untrained.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-white">Recorded, not trained yet</h2>
          <ul className="mt-3 space-y-2">
            {untrained.map((label) => (
              <li
                key={label}
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm"
              >
                <span className="font-mono tracking-[0.1em] text-white">{label}</span>
                <span className="text-xs text-muted-foreground">
                  {takesByLabel[label]} take{takesByLabel[label] === 1 ? "" : "s"} · waiting for a retrain
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 border-t border-border pt-8">
        {isLoadingAuth ? (
          <p className="text-sm text-muted-foreground">Checking your session…</p>
        ) : isAuthenticated ? (
          <AddSignRecorder ownerEmail={user?.email} onSaved={() => setRefreshKey((key) => key + 1)} />
        ) : (
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-white">Add a sign</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Recording takes belongs to a person, so it needs an account. Joining a call never does.
            </p>
            <button
              type="button"
              onClick={navigateToLogin}
              className="mt-4 flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Sign in to add a sign
            </button>
          </section>
        )}
      </div>
    </div>
  );
}