"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sendRequest } from "./actions";
import ui from "../app-ui.module.css";
import styles from "./ask.module.css";
import { shrinkImage } from "@/lib/client/shrink-image";

type Mode = "text" | "voice" | "photo";

type Card = {
  is_shopping_request: boolean;
  heard: string;
  item: string;
  details: string;
  quantity: number;
  budget_naira: number | null;
  area: string | null;
  search_text: string;
};

const MAX_RECORD_SECONDS = 60;
const PHOTO_MAX_SIDE = 1280;

const EXAMPLES = [
  "Tokunbo iPhone 12, 128GB. My budget na 400k",
  "Small generator for my fan and TV, under 250k",
  "2 chest freezers for my fish business",
];

const ICONS: Record<Mode, string> = {
  text: "M4 5h16v2H4V5zm0 6h16v2H4v-2zm0 6h10v2H4v-2z",
  voice: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm-7 9h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V21h-2v-2.1A7 7 0 0 1 5 12z",
  photo: "M9 4h6l1.5 2H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3.5L9 4zm3 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
};

const LABELS: Record<Mode, string> = { text: "Type it", voice: "Voice note", photo: "Photo" };

export function AskPanel() {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("");
  const [caption, setCaption] = useState("");
  const [audio, setAudio] = useState<Blob | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [busy, setBusy] = useState<null | "reading" | "sending">(null);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const router = useRouter();

  const ready =
    (mode === "text" && text.trim().length > 0) ||
    (mode === "voice" && audio !== null) ||
    (mode === "photo" && photo !== null);

  async function readRequest() {
    setBusy("reading");
    setError(null);
    try {
      const form = new FormData();
      form.set("kind", mode);
      if (mode === "text") form.set("text", text);
      if (mode === "voice" && audio) form.set("file", audio, "voice-note");
      if (mode === "photo" && photo) {
        form.set("file", photo, "photo.jpg");
        form.set("caption", caption);
      }
      const res = await fetch("/api/request-card", { method: "POST", body: form });
      const body = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong. Try again.");
      const c = body.card as Card;
      if (!c.is_shopping_request) {
        throw new Error("That doesn't sound like something to buy. Try: “I wan buy tokunbo iPhone 12, budget 400k”.");
      }
      setCard(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function send() {
    if (!card) return;
    setBusy("sending");
    setError(null);
    const result = await sendRequest({
      inputKind: mode,
      heard: card.heard,
      item: card.item,
      details: card.details,
      quantity: card.quantity,
      budgetNaira: card.budget_naira,
      area: card.area,
      searchText: card.search_text,
    });
    if (result.ok) {
      router.push(`/buyer/requests/${result.requestId}`);
    } else {
      setBusy(null);
      setError(result.error);
    }
  }

  function startOver() {
    setCard(null);
    setError(null);
    setText("");
    setCaption("");
    setAudio(null);
    setPhoto(null);
  }

  if (card) {
    return (
      <div className={`${ui.card} ${styles.panel}`}>
        <p className={styles.heard}>
          <span className={styles.heardLabel}>We heard</span>“{card.heard}”
        </p>
        <h2 className={ui.h2}>Check your request</h2>
        <p className={ui.muted}>Fix anything we got wrong, then send it to nearby shops.</p>
        <div className={styles.fields}>
          <label className={`${ui.field} ${styles.wide}`}>
            Item
            <input className={ui.input} value={card.item} onChange={(e) => setCard({ ...card, item: e.target.value })} />
          </label>
          <label className={`${ui.field} ${styles.wide}`}>
            Details
            <input className={ui.input} value={card.details} onChange={(e) => setCard({ ...card, details: e.target.value })} />
          </label>
          <label className={ui.field}>
            Quantity
            <input
              className={ui.input}
              type="number"
              min={1}
              value={card.quantity}
              onChange={(e) => setCard({ ...card, quantity: Math.max(1, Number(e.target.value) || 1) })}
            />
          </label>
          <label className={ui.field}>
            Budget (₦)
            <input
              className={ui.input}
              type="number"
              min={0}
              placeholder="No budget"
              value={card.budget_naira ?? ""}
              onChange={(e) => setCard({ ...card, budget_naira: e.target.value ? Number(e.target.value) : null })}
            />
          </label>
          <label className={`${ui.field} ${styles.wide}`}>
            Area
            <input
              className={ui.input}
              placeholder="Anywhere in Calabar"
              value={card.area ?? ""}
              onChange={(e) => setCard({ ...card, area: e.target.value || null })}
            />
          </label>
        </div>
        {error && <p className={ui.error}>{error}</p>}
        <div className={styles.actions}>
          <button className={`${ui.btnPrimary} ${ui.btnLarge}`} onClick={send} disabled={busy !== null || !card.item.trim()}>
            {busy === "sending" ? "Asking nearby shops…" : "Send to shops"}
          </button>
          <button className={`${ui.btnGhost} ${ui.btnLarge}`} onClick={startOver} disabled={busy !== null}>
            Start over
          </button>
        </div>
        {busy === "sending" && (
          <p className={ui.muted}>Each matching shop&apos;s sales agent is pricing an offer for you. This takes a few seconds.</p>
        )}
      </div>
    );
  }

  return (
    <div className={`${ui.card} ${styles.panel}`}>
      <div className={styles.tabsRow}>
        <div className={ui.tabs} role="tablist" aria-label="How do you want to ask?">
          {(["text", "voice", "photo"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              className={`${ui.tab} ${mode === m ? ui.tabOn : ""}`}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[m]} fill="currentColor" fillRule="evenodd" />
              </svg>
              {LABELS[m]}
            </button>
          ))}
        </div>
      </div>

      {mode === "text" && (
        <div className={styles.textMode}>
          <textarea
            className={`${ui.input} ${styles.textarea}`}
            rows={3}
            maxLength={1000}
            placeholder="What do you want? Say it your own way, English or Pidgin."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && ready && !busy) {
                e.preventDefault();
                readRequest();
              }
            }}
          />
          <div className={styles.examples}>
            <span className={ui.muted}>Try:</span>
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" className={styles.example} onClick={() => setText(ex)}>
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}
      {mode === "voice" && <VoiceRecorder audio={audio} onAudio={setAudio} onError={setError} />}
      {mode === "photo" && (
        <PhotoPicker photo={photo} onPhoto={setPhoto} caption={caption} onCaption={setCaption} onError={setError} />
      )}

      {error && <p className={ui.error}>{error}</p>}
      <div className={styles.actions}>
        <button className={`${ui.btnPrimary} ${ui.btnLarge}`} onClick={readRequest} disabled={!ready || busy !== null}>
          {busy === "reading" ? "Reading your request…" : "Continue"}
        </button>
      </div>
    </div>
  );
}

function VoiceRecorder({
  audio,
  onAudio,
  onError,
}: {
  audio: Blob | null;
  onAudio: (b: Blob | null) => void;
  onError: (e: string | null) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const url = useObjectUrl(audio);

  // Stop the mic if the component goes away mid-recording.
  useEffect(() => () => stop(), []);

  async function start() {
    onError(null);
    onAudio(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      onError("Allow microphone access to record a voice note.");
      return;
    }
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      onAudio(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    };
    rec.start();
    recorder.current = rec;
    setRecording(true);
    setSeconds(0);
    timer.current = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_RECORD_SECONDS) stop();
        return s + 1;
      });
    }, 1000);
  }

  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
    setRecording(false);
  }

  return (
    <div className={styles.voice}>
      <button
        type="button"
        className={`${styles.mic} ${recording ? styles.micOn : ""}`}
        onClick={recording ? stop : start}
        aria-label={recording ? "Stop recording" : "Record voice note"}
      >
        {recording ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICONS.voice} fill="currentColor" />
          </svg>
        )}
      </button>
      <p className={styles.voiceLabel}>
        {recording
          ? `Recording… ${seconds}s of ${MAX_RECORD_SECONDS}s. Tap to stop.`
          : audio
            ? "Got it. Play it back, or tap to record again."
            : "Tap and speak. English or Pidgin: the item, any details, your budget."}
      </p>
      {url && !recording && <audio controls src={url} className={styles.audio} />}
    </div>
  );
}

function PhotoPicker({
  photo,
  onPhoto,
  caption,
  onCaption,
  onError,
}: {
  photo: Blob | null;
  onPhoto: (b: Blob | null) => void;
  caption: string;
  onCaption: (c: string) => void;
  onError: (e: string | null) => void;
}) {
  const url = useObjectUrl(photo);

  async function pick(file: File | undefined) {
    onError(null);
    if (!file) return;
    try {
      onPhoto(await shrinkImage(file, PHOTO_MAX_SIDE));
    } catch {
      onError("Couldn't open that image. Try a JPG or PNG.");
    }
  }

  return (
    <div className={styles.photo}>
      <label className={styles.drop}>
        <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
        {url ? (
          /* eslint-disable-next-line @next/next/no-img-element -- local blob preview */
          <img src={url} alt="Your photo" className={styles.preview} />
        ) : (
          <span className={styles.dropText}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={ICONS.photo} fill="currentColor" fillRule="evenodd" />
            </svg>
            Snap or choose a photo of what you want
          </span>
        )}
      </label>
      <input
        className={ui.input}
        placeholder="Add a note (optional), e.g. budget 50k"
        maxLength={300}
        value={caption}
        onChange={(e) => onCaption(e.target.value)}
      />
    </div>
  );
}

/** Object URL for previewing a blob; the previous URL is freed when it changes. */
function useObjectUrl(blob: Blob | null): string | null {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  const previous = useRef<string | null>(null);
  useEffect(() => {
    if (previous.current && previous.current !== url) URL.revokeObjectURL(previous.current);
    previous.current = url;
  }, [url]);
  return url;
}
