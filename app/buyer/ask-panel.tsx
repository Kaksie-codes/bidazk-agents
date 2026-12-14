"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sendRequest } from "./actions";
import styles from "./ask.module.css";

type Mode = "voice" | "photo" | "text";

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

export function AskPanel() {
  const [mode, setMode] = useState<Mode>("voice");
  const [text, setText] = useState("");
  const [caption, setCaption] = useState("");
  const [audio, setAudio] = useState<Blob | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);

  const ready =
    (mode === "text" && text.trim().length > 0) ||
    (mode === "voice" && audio !== null) ||
    (mode === "photo" && photo !== null);

  async function readRequest() {
    setBusy(true);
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
      setBusy(false);
    }
  }

  async function send() {
    if (!card) return;
    setBusy(true);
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
    setBusy(false);
    if (result.ok) setSentId(result.requestId);
    else setError(result.error);
  }

  function startOver() {
    setCard(null);
    setSentId(null);
    setError(null);
    setText("");
    setCaption("");
    setAudio(null);
    setPhoto(null);
  }

  if (sentId && card) {
    return (
      <div className={styles.panel}>
        <p className={styles.sent}>
          Sent. Nearby shops can now see your request for <strong>{card.item}</strong>.
        </p>
        <p className={styles.muted}>Their agents&apos; offers will show here (coming in the next batch).</p>
        <button className={styles.secondary} onClick={startOver}>
          Ask for something else
        </button>
      </div>
    );
  }

  if (card) {
    return (
      <div className={styles.panel}>
        <p className={styles.heard}>
          <span className={styles.muted}>We heard:</span> “{card.heard}”
        </p>
        <h2 className={styles.cardTitle}>Check your request</h2>
        <div className={styles.fields}>
          <label>
            Item
            <input value={card.item} onChange={(e) => setCard({ ...card, item: e.target.value })} />
          </label>
          <label>
            Details
            <input value={card.details} onChange={(e) => setCard({ ...card, details: e.target.value })} />
          </label>
          <label>
            Quantity
            <input
              type="number"
              min={1}
              value={card.quantity}
              onChange={(e) => setCard({ ...card, quantity: Math.max(1, Number(e.target.value) || 1) })}
            />
          </label>
          <label>
            Budget (₦)
            <input
              type="number"
              min={0}
              placeholder="No budget"
              value={card.budget_naira ?? ""}
              onChange={(e) => setCard({ ...card, budget_naira: e.target.value ? Number(e.target.value) : null })}
            />
          </label>
          <label>
            Area
            <input
              placeholder="Anywhere in Calabar"
              value={card.area ?? ""}
              onChange={(e) => setCard({ ...card, area: e.target.value || null })}
            />
          </label>
        </div>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          <button className={styles.primary} onClick={send} disabled={busy || !card.item.trim()}>
            {busy ? "Sending…" : "Send to shops"}
          </button>
          <button className={styles.secondary} onClick={startOver} disabled={busy}>
            Start over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <div className={styles.tabs} role="tablist">
        {(["voice", "photo", "text"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            className={mode === m ? styles.tabActive : styles.tab}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
          >
            {m === "voice" ? "Voice note" : m === "photo" ? "Photo" : "Type it"}
          </button>
        ))}
      </div>

      {mode === "voice" && <VoiceRecorder audio={audio} onAudio={setAudio} onError={setError} />}
      {mode === "photo" && (
        <PhotoPicker photo={photo} onPhoto={setPhoto} caption={caption} onCaption={setCaption} onError={setError} />
      )}
      {mode === "text" && (
        <textarea
          className={styles.textarea}
          rows={3}
          maxLength={1000}
          placeholder="e.g. I wan buy tokunbo iPhone 12, 128GB, budget 400k"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      )}

      {error && <p className={styles.error}>{error}</p>}
      <button className={styles.primary} onClick={readRequest} disabled={!ready || busy}>
        {busy ? "Reading your request…" : "Continue"}
      </button>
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
    <div className={styles.recorder}>
      {recording ? (
        <button className={styles.recordStop} onClick={stop}>
          ■ Stop ({seconds}s / {MAX_RECORD_SECONDS}s)
        </button>
      ) : (
        <button className={styles.record} onClick={start}>
          ● {audio ? "Record again" : "Record voice note"}
        </button>
      )}
      {url && !recording && <audio controls src={url} className={styles.audio} />}
      <p className={styles.muted}>Speak in English or Pidgin. Say the item, any details, and your budget.</p>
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
      onPhoto(await shrinkImage(file));
    } catch {
      onError("Couldn't open that image. Try a JPG or PNG.");
    }
  }

  return (
    <div className={styles.photo}>
      <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
      {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
      {url && <img src={url} alt="Your photo" className={styles.preview} />}
      <input
        className={styles.caption}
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

/** Phone photos are often 5+ MB; shrink to fit the upload limit and send faster. */
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", 0.85),
  );
}
