import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, PhoneOff, Plus, Repeat } from "lucide-react";
import { base44 } from "@/api/base44Client";
import VideoTile from "@/components/call/VideoTile";
import CaptionStrip from "@/components/call/CaptionStrip";
import CaptionAssistant from "@/components/call/CaptionAssistant";
import SignTakeCoach from "@/components/coach/SignTakeCoach";
import RoomShare from "@/components/call/RoomShare";
import RoleChoice from "@/components/call/RoleChoice";
import SpeakPanel from "@/components/call/SpeakPanel";
import SignReaderPanel from "@/components/call/SignReaderPanel";
import SayPanel from "@/components/call/SayPanel";
import SpeechToSignPanel from "@/components/sign/SpeechToSignPanel";
import useCallRoom from "@/hooks/useCallRoom";
import useSignRecognition from "@/hooks/useSignRecognition";

const STATUS_TEXT = {
  idle: "Not connected",
  camera: "Camera on, no call yet",
  waiting: "Waiting for someone to join",
  connecting: "Connecting…",
  connected: "Connected",
  ended: "Call ended",
  error: "Problem",
};

export default function CallExperience({ initialCode = "" }) {
  const { code, status, busy, error, localStream, remoteStream, startCamera, createCall, joinCall, endCall } =
    useCallRoom();

  const selfVideoRef = useRef(null);
  const selfOverlayRef = useRef(null);
  const peerVideoRef = useRef(null);

  const [reading, setReading] = useState(false);
  const [mode, setMode] = useState("signs");
  const [captions, setCaptions] = useState([]);
  const [joinCode, setJoinCode] = useState(initialCode);
  const [autoJoined, setAutoJoined] = useState(false);
  const [incomingSpeech, setIncomingSpeech] = useState(null);
  const [draft, setDraft] = useState("");
  const [role, setRole] = useState(null);

  const myCaptionIds = useRef(new Set());
  const lastIncomingId = useRef(null);
  const primed = useRef(false);

  // The starting question: which side of the call this person is on. Kept so it
  // is only asked once per device.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("signbridge.role");
      if (saved === "hearing" || saved === "deaf") setRole(saved);
    } catch {
      /* the question is simply asked again */
    }
  }, []);

  const chooseRole = (next) => {
    setRole(next);
    try {
      if (next) window.localStorage.setItem("signbridge.role", next);
      else window.localStorage.removeItem("signbridge.role");
    } catch {
      /* the choice still holds for this call */
    }
  };

  useEffect(() => {
    if (selfVideoRef.current && localStream) selfVideoRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    if (peerVideoRef.current && remoteStream) peerVideoRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  useEffect(() => {
    if (!initialCode || autoJoined) return;
    setAutoJoined(true);
    setJoinCode(initialCode.toUpperCase());
    joinCall(initialCode);
  }, [initialCode, autoJoined, joinCall]);

  useEffect(() => {
    if (!localStream && reading) setReading(false);
  }, [localStream, reading]);

  // Reading hands is the signing side's job; leaving that side stops the camera model.
  useEffect(() => {
    if (role !== "deaf" && reading) setReading(false);
  }, [role, reading]);

  const pushCaption = useCallback(
    async (text, source) => {
      const clean = (text || "").trim();
      if (!clean) return;

      const entry = { id: `local-${Date.now()}`, text: clean, source, createdAt: new Date().toISOString() };
      setCaptions((previous) => [...previous, entry].slice(-8));
      if (!code) return;

      try {
        const record = await base44.entities.Caption.create({
          roomCode: code,
          text: clean,
          source,
          createdAt: entry.createdAt,
        });
        myCaptionIds.current.add(record.id);
        setCaptions((previous) =>
          previous.map((line) =>
            line.id === entry.id
              ? { id: record.id, text: record.text, source: record.source, createdAt: record.createdAt || entry.createdAt }
              : line,
          ),
        );
      } catch {
        /* the line stays on this screen, the other side may miss it */
      }
    },
    [code],
  );

  useEffect(() => {
    if (!code) return undefined;

    let alive = true;

    const load = async () => {
      let page;
      try {
        page = await base44.entities.Caption.filter({ roomCode: code }, { sort: "created_date", limit: 12 });
      } catch {
        return;
      }
      if (!alive) return;

      // Speech the other person produced is signed here, on this side.
      const remoteSpeech = page.items.filter(
        (item) => item.source === "speech" && !myCaptionIds.current.has(item.id),
      );
      const newest = remoteSpeech[remoteSpeech.length - 1];
      if (newest && newest.id !== lastIncomingId.current) {
        lastIncomingId.current = newest.id;
        if (primed.current) setIncomingSpeech({ text: newest.text, at: Date.now() });
      }
      primed.current = true;

      setCaptions((previous) => {
        const pending = previous.filter(
          (line) => String(line.id).startsWith("local-") && Date.now() - new Date(line.createdAt).getTime() < 6000,
        );
        const fromServer = page.items.map((item) => ({
          id: item.id,
          text: item.text,
          source: item.source,
          createdAt: item.createdAt || item.created_date,
        }));
        return [...fromServer, ...pending]
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
          .slice(-8);
      });
    };

    load();
    const interval = setInterval(load, 2000);
    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, [code]);

  const { status: readStatus, readout, error: readError } = useSignRecognition({
    videoRef: selfVideoRef,
    overlayRef: selfOverlayRef,
    active: reading,
    mode,
    // A read sign joins the sentence being built instead of firing a line of its own;
    // spelled letters join the word in progress, without spaces.
    onWord: (word) =>
      setDraft((previous) => {
        if (mode === "spell") return `${previous}${word}`.slice(0, 40);
        const tokens = previous.trim().split(/\s+/).filter(Boolean);
        if (tokens.length >= 12) return previous;
        return previous ? `${previous} ${word}` : word;
      }),
  });

  const submitJoin = (event) => {
    event.preventDefault();
    joinCall(joinCode);
  };

  return (
    <div className="grid gap-3 lg:grid-cols-[1.7fr_1fr] lg:gap-4">
      <div className="space-y-3">
        {!role && <RoleChoice onChoose={chooseRole} />}

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3">
          <button
            type="button"
            onClick={startCamera}
            disabled={Boolean(localStream) || busy}
            className="flex h-10 items-center gap-2 rounded-xl border border-border bg-secondary/60 px-3 text-sm font-semibold text-foreground disabled:opacity-50"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Start camera
          </button>
          <button
            type="button"
            onClick={createCall}
            disabled={Boolean(code) || busy}
            className="flex h-10 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create a call
          </button>
          {code && (
            <button
              type="button"
              onClick={endCall}
              className="flex h-10 items-center gap-2 rounded-xl border border-destructive/50 bg-destructive/15 px-3 text-sm font-semibold text-foreground"
            >
              <PhoneOff className="h-4 w-4" aria-hidden="true" />
              End call
            </button>
          )}
          <span className="ml-auto flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground">
            <span className={`h-1.5 w-1.5 rounded-full ${status === "connected" ? "bg-sign" : status === "error" ? "bg-destructive" : "bg-muted-foreground"}`} />
            {STATUS_TEXT[status] || status}
          </span>
          {role && (
            <button
              type="button"
              onClick={() => chooseRole(null)}
              className="flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              {role === "hearing" ? "I speak" : "I sign"} · change
            </button>
          )}
        </div>

        {error && (
          <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm leading-relaxed text-foreground">
            {error}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <VideoTile
            label="You"
            hint="Camera off — start your camera to appear here."
            videoRef={selfVideoRef}
            overlayRef={selfOverlayRef}
            hasVideo={Boolean(localStream)}
            mirrored
            statusLabel={localStream ? "Live" : "Idle"}
          />
          <VideoTile
            label="The other person"
            hint={code ? "Waiting for someone to join with your room code." : "Create a call or join one with a code."}
            videoRef={peerVideoRef}
            hasVideo={Boolean(remoteStream)}
            muted={false}
            statusLabel={remoteStream ? "Live" : undefined}
          />
        </div>

        <CaptionStrip
          lines={captions}
          emptyText="Captions appear here: your signs on one side, their speech on the other."
        />

        <CaptionAssistant roomCode={code} lines={captions} />

        <SignTakeCoach roomCode={code} />

        {role === "deaf" && (
          <SayPanel draft={draft} onDraftChange={setDraft} onSay={(text) => pushCaption(text, "sign")} />
        )}
      </div>

      <div className="space-y-3">
        {role === "deaf" && <SpeechToSignPanel onCaption={pushCaption} incoming={incomingSpeech} />}

        {code ? (
          <RoomShare code={code} />
        ) : (
          <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <h2 className="text-sm font-semibold text-foreground">Join with a code</h2>
            <form onSubmit={submitJoin} className="mt-3 flex gap-2">
              <input
                aria-label="Room code"
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase().slice(0, 6))}
                placeholder="ABC123"
                className="h-10 w-full rounded-xl border border-border bg-background px-3 font-mono text-sm uppercase tracking-[0.2em] text-foreground placeholder:text-muted-foreground/60"
              />
              <button
                type="submit"
                disabled={busy}
                className="h-10 shrink-0 rounded-xl border border-border bg-secondary/60 px-3 text-sm font-semibold text-foreground disabled:opacity-50"
              >
                Join
              </button>
            </form>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">No account needed to join a call.</p>
          </section>
        )}

        {role === "hearing" && <SpeakPanel onSpoken={(text) => pushCaption(text, "speech")} />}

        {role === "deaf" && (
          <SignReaderPanel
            active={reading}
            onToggle={() => setReading((current) => !current)}
            hasCamera={Boolean(localStream)}
            status={readStatus}
            readout={readout}
            error={readError}
            mode={mode}
            onModeChange={setMode}
          />
        )}

        {role === null && (
          <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm leading-relaxed text-muted-foreground">
            Choose a side above, and the panels for it appear here.
          </p>
        )}
      </div>
    </div>
  );
}