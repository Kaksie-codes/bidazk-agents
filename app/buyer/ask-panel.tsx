"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { sendRequest } from "./actions";
import ui from "../app-ui.module.css";
import styles from "./ask.module.css";
import { shrinkImage } from "@/lib/client/shrink-image";
import { MAX_VOICE_SECONDS, useCanDictate, useClipRecorder, useDictation } from "./use-voice";
import { naira } from "@/lib/bidding/price";

type Card = {
  is_shopping_request: boolean;
  heard: string;
  item: string;
  details: string;
  quantity: number;
  budget_naira: number | null;
  area: string | null;
  search_text: string;
  sure: boolean;
  budget_hints: number[];
};

// After the AI reads the ask: straight to shops when it is sure and has a
// budget; one budget question when that is missing; the full check only
// when the AI had to guess the item.
type Step = "budget" | "review";

type Photo = { id: string; blob: Blob; url: string };

const MAX_TEXT = 1000;
const MAX_PHOTOS = 4;
const PHOTO_MAX_SIDE = 1280;
const EASE = [0.22, 1, 0.36, 1] as const;

// Short labels keep the row on one line; a click fills in the full ask.
const EXAMPLES = [
  { label: "Tokunbo iPhone 12, ₦400k", text: "Tokunbo iPhone 12, 128GB. My budget na 400k" },
  { label: "Generator for fan and TV", text: "Small generator for my fan and TV, under 250k" },
  { label: "2 chest freezers", text: "2 chest freezers for my fish business" },
];

// Cycles in the empty box, so it shows what people can ask.
const PROMPTS = [
  "What do you want to buy?",
  "Tokunbo iPhone 12, 128GB. Budget na 400k…",
  "Snap the spare part you need…",
  "Small generator for my fan and TV…",
  "Speak it in Pidgin, we go understand…",
];

const ICON = {
  camera:
    "M9 4h6l1.5 2H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3.5L9 4zm3 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm-7 9h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V21h-2v-2.1A7 7 0 0 1 5 12z",
  arrow: "M11 19V8.4l-4.3 4.3L5.3 11.3 12 4.6l6.7 6.7-1.4 1.4L13 8.4V19h-2z",
  close: "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z",
  spark: "M12 2l1.8 5.6L19.5 9l-5.7 1.5L12 16l-1.8-5.5L4.5 9l5.7-1.4L12 2zm6 12 .9 2.6 2.6.9-2.6.9L18 21l-.9-2.6-2.6-.9 2.6-.9L18 14z",
};

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function AskPanel() {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [clip, setClip] = useState<Blob | null>(null);
  // Whether the words in the box came from the mic, for the request's input kind.
  const [spoke, setSpoke] = useState(false);
  const [busy, setBusy] = useState<null | "reading" | "sending">(null);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [step, setStep] = useState<Step | null>(null);
  const router = useRouter();

  const canDictate = useCanDictate();
  const dictation = useDictation(setText, setError);
  const recorder = useClipRecorder(setClip, setError);
  const live = dictation.listening || recorder.recording;
  const seconds = dictation.listening ? dictation.seconds : recorder.seconds;

  // Free photo previews when the page goes away.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const ready = !live && (text.trim().length > 0 || clip !== null || photos.length > 0);

  function toggleVoice() {
    if (dictation.listening) return dictation.stop();
    if (recorder.recording) return recorder.stop();
    if (canDictate) {
      setSpoke(true);
      dictation.start(text);
    } else {
      setClip(null);
      recorder.start();
    }
  }

  async function addPhotos(files: FileList | null) {
    setError(null);
    if (!files?.length) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return setError(`You can add up to ${MAX_PHOTOS} photos.`);
    const picked = Array.from(files).slice(0, room);
    try {
      const shrunk = await Promise.all(picked.map((f) => shrinkImage(f, PHOTO_MAX_SIDE)));
      setPhotos((prev) => [
        ...prev,
        ...shrunk.map((blob) => ({ id: crypto.randomUUID(), blob, url: URL.createObjectURL(blob) })),
      ]);
      if (files.length > room) setError(`Only ${MAX_PHOTOS} photos fit. We kept the first ${room}.`);
    } catch {
      setError("Couldn't open that image. Try a JPG or PNG.");
    }
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const gone = prev.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return prev.filter((p) => p.id !== id);
    });
  }

  async function readRequest() {
    if (!ready || busy) return;
    setBusy("reading");
    setError(null);
    try {
      const form = new FormData();
      if (text.trim()) form.set("text", text.trim().slice(0, MAX_TEXT));
      if (clip) form.set("audio", clip, "voice-note");
      photos.forEach((p, i) => form.append("photos", p.blob, `photo-${i + 1}.jpg`));
      const res = await fetch("/api/request-card", { method: "POST", body: form });
      const body = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong. Try again.");
      const c = body.card as Card;
      if (!c.is_shopping_request) {
        throw new Error("That doesn't sound like something to buy. Try: “I wan buy tokunbo iPhone 12, budget 400k”.");
      }
      setCard(c);
      if (!c.sure) setStep("review");
      else if (c.budget_naira === null) setStep("budget");
      else return send(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
    setBusy(null);
  }

  async function send(card: Card) {
    setBusy("sending");
    setError(null);
    const result = await sendRequest({
      inputKind: photos.length > 0 ? "photo" : clip || spoke ? "voice" : "text",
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
      // Stay busy until the next page replaces this one.
    } else {
      setBusy(null);
      setError(result.error);
    }
  }

  function startOver() {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setCard(null);
    setStep(null);
    setError(null);
    setText("");
    setPhotos([]);
    setClip(null);
    setSpoke(false);
  }

  return (
    <div className={styles.stage}>
      <span className={styles.glow} aria-hidden="true" />
      <AnimatePresence mode="wait" initial={false}>
        {card && step ? (
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            {step === "budget" ? (
              <BudgetAsk
                card={card}
                photos={photos}
                busy={busy}
                error={error}
                onSend={(budget) => send({ ...card, budget_naira: budget })}
                onEdit={() => setStep("review")}
                onStartOver={startOver}
              />
            ) : (
              <Review
                card={card}
                onCard={setCard}
                photos={photos}
                busy={busy}
                error={error}
                onSend={() => send(card)}
                onStartOver={startOver}
              />
            )}
          </motion.div>
        ) : (
          <motion.div
            key="compose"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.55, ease: EASE, delay: 0.15 }}
          >
            <div
              className={`${styles.composer} ${live ? styles.composerLive : ""} ${busy ? styles.composerBusy : ""}`}
            >
              {busy && <span className={styles.progress} aria-hidden="true" />}

              {/* Attachments: photos and, without live dictation, the voice clip. */}
              <AnimatePresence initial={false}>
                {(photos.length > 0 || clip) && (
                  <motion.div
                    className={styles.attachments}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                  >
                    <div className={styles.attachRow}>
                      <AnimatePresence initial={false}>
                        {photos.map((p) => (
                          <motion.div
                            key={p.id}
                            layout
                            className={styles.thumb}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{ type: "spring", stiffness: 380, damping: 28 }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                            <img src={p.url} alt="Your photo" />
                            <button
                              type="button"
                              className={styles.remove}
                              onClick={() => removePhoto(p.id)}
                              aria-label="Remove photo"
                              disabled={busy !== null}
                            >
                              <Icon d={ICON.close} />
                            </button>
                          </motion.div>
                        ))}
                        {clip && (
                          <motion.div
                            key="clip"
                            layout
                            className={styles.clip}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                          >
                            <ClipPlayer clip={clip} />
                            <button
                              type="button"
                              className={styles.removeInline}
                              onClick={() => setClip(null)}
                              aria-label="Remove voice note"
                              disabled={busy !== null}
                            >
                              <Icon d={ICON.close} />
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className={styles.inputWrap}>
                {dictation.listening ? (
                  <div className={styles.liveText} aria-live="polite">
                    {text}
                    {dictation.interim && <span className={styles.interim}> {dictation.interim}</span>}
                    <i className={styles.caret} />
                  </div>
                ) : (
                  <textarea
                    className={styles.input}
                    rows={2}
                    maxLength={MAX_TEXT}
                    aria-label="What do you want to buy?"
                    value={text}
                    disabled={busy !== null}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        readRequest();
                      }
                    }}
                  />
                )}
                {!text && !dictation.interim && <CyclingPrompt listening={dictation.listening} />}
              </div>

              <div className={styles.toolbar}>
                <div className={styles.tools}>
                  <label
                    className={`${styles.tool} ${photos.length >= MAX_PHOTOS || busy || live ? styles.toolOff : ""}`}
                    title={`Add photos (up to ${MAX_PHOTOS})`}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={photos.length >= MAX_PHOTOS || busy !== null || live}
                      onChange={(e) => {
                        addPhotos(e.target.files);
                        e.target.value = "";
                      }}
                    />
                    <Icon d={ICON.camera} />
                    <span className={styles.toolLabel}>Photo</span>
                  </label>
                  <button
                    type="button"
                    className={`${styles.tool} ${live ? styles.toolLive : ""}`}
                    onClick={toggleVoice}
                    disabled={busy !== null}
                    aria-label={live ? "Stop" : canDictate ? "Speak your request" : "Record a voice note"}
                  >
                    {live ? <span className={styles.stopSquare} /> : <Icon d={ICON.mic} />}
                    <span className={styles.toolLabel}>{live ? "Stop" : "Speak"}</span>
                  </button>

                  <AnimatePresence>
                    {live && (
                      <motion.div
                        className={styles.meter}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -8 }}
                        transition={{ duration: 0.25 }}
                      >
                        <span className={styles.bars} aria-hidden="true">
                          <i />
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                        <span>
                          {dictation.listening ? "Listening" : "Recording"} {clock(seconds)}
                          <span className={styles.meterMax}> / {clock(MAX_VOICE_SECONDS)}</span>
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className={styles.sendArea}>
                  {ready && busy === null && !live && (
                    <span className={styles.hint} aria-hidden="true">
                      <kbd>↵</kbd> to continue
                    </span>
                  )}
                  <button
                    type="button"
                    className={styles.send}
                    onClick={readRequest}
                    disabled={!ready || busy !== null}
                    aria-label="Continue"
                  >
                    {busy ? (
                      <>
                        <span className={styles.spinner} aria-hidden="true" />
                        <span className={styles.sendLabel}>{busy === "reading" ? "Reading…" : "Sending…"}</span>
                      </>
                    ) : (
                      <>
                        <span className={styles.sendLabel}>Continue</span>
                        <Icon d={ICON.arrow} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <AnimatePresence>
              {busy === "sending" && (
                <motion.p
                  className={styles.status}
                  role="status"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  Got it: <strong>{card?.item}</strong>. Sending it to shops near you…
                </motion.p>
              )}
              {error && (
                <motion.p
                  className={styles.error}
                  role="alert"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <div className={styles.examples}>
              <span className={styles.examplesLabel}>
                <Icon d={ICON.spark} />
                Try
              </span>
              {EXAMPLES.map((ex, i) => (
                <motion.button
                  key={ex.label}
                  type="button"
                  className={styles.example}
                  onClick={() => {
                    setText(ex.text);
                    setSpoke(false);
                  }}
                  disabled={busy !== null || live}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE, delay: 0.35 + i * 0.08 }}
                >
                  {ex.label}
                  <Icon d={ICON.arrow} />
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The empty box's placeholder, cycling through example asks. */
function CyclingPrompt({ listening }: { listening: boolean }) {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduced || listening) return;
    const t = setInterval(() => setI((n) => (n + 1) % PROMPTS.length), 3200);
    return () => clearInterval(t);
  }, [reduced, listening]);

  const line = listening ? "Go ahead, we're listening…" : PROMPTS[i];
  return (
    <span className={styles.prompt} aria-hidden="true">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={line}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          {line}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function ClipPlayer({ clip }: { clip: Blob }) {
  const url = useMemo(() => URL.createObjectURL(clip), [clip]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return <audio controls src={url} className={styles.clipAudio} />;
}

/** The one question asked before sending, and only when no budget was given:
    shops use it to price, rank and decide how much to take off. */
function BudgetAsk({
  card,
  photos,
  busy,
  error,
  onSend,
  onEdit,
  onStartOver,
}: {
  card: Card;
  photos: Photo[];
  busy: null | "reading" | "sending";
  error: string | null;
  onSend: (budgetNaira: number | null) => void;
  onEdit: () => void;
  onStartOver: () => void;
}) {
  const [other, setOther] = useState("");
  const [picked, setPicked] = useState<number | "none" | null>(null);
  const amount = Number(other.replace(/[^\d]/g, ""));
  const sending = busy === "sending";

  function go(choice: number | "none") {
    if (busy) return;
    setPicked(choice);
    onSend(choice === "none" ? null : choice);
  }

  return (
    <div className={`${styles.composer} ${styles.ask} ${sending ? styles.composerBusy : ""}`}>
      {sending && <span className={styles.progress} aria-hidden="true" />}

      <div className={styles.understood}>
        {photos[0] && (
          /* eslint-disable-next-line @next/next/no-img-element -- local blob preview */
          <img className={styles.understoodPhoto} src={photos[0].url} alt="" />
        )}
        <div className={styles.understoodText}>
          <span className={styles.understoodLabel}>
            <Icon d={ICON.spark} />
            Got it
          </span>
          <p className={styles.understoodItem}>
            {card.quantity > 1 ? `${card.quantity} × ` : ""}
            {card.item}
          </p>
          {(card.details || card.area) && (
            <p className={styles.understoodMeta}>{[card.details, card.area].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        <button type="button" className={styles.editLink} onClick={onEdit} disabled={busy !== null}>
          Edit
        </button>
      </div>

      <div className={styles.question}>
        <h2 className={styles.questionTitle}>What&apos;s your budget?</h2>
        <p className={ui.muted}>Shops use it to price their offers, and their agents bargain toward it.</p>
      </div>

      {card.budget_hints.length > 0 && (
        <div className={styles.budgets} role="group" aria-label="Pick a budget">
          {card.budget_hints.map((b, i) => (
            <motion.button
              key={b}
              type="button"
              className={`${styles.budget} ${picked === b ? styles.budgetOn : ""}`}
              onClick={() => go(b)}
              disabled={busy !== null}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE, delay: 0.1 + i * 0.06 }}
            >
              <span className={styles.budgetUpTo}>Up to</span>
              {naira(b * 100)}
              {picked === b && sending && <span className={styles.spinner} aria-hidden="true" />}
            </motion.button>
          ))}
        </div>
      )}

      <form
        className={styles.otherRow}
        onSubmit={(e) => {
          e.preventDefault();
          if (amount > 0) go(amount);
        }}
      >
        <label className={styles.otherField}>
          <span className={styles.naira} aria-hidden="true">
            ₦
          </span>
          <input
            inputMode="numeric"
            placeholder={card.budget_hints.length ? "Or type your own" : "Type your budget"}
            aria-label="Your budget in naira"
            value={other ? Number(amount).toLocaleString("en-NG") : ""}
            onChange={(e) => setOther(e.target.value)}
            disabled={busy !== null}
          />
        </label>
        <button type="submit" className={styles.send} disabled={!(amount > 0) || busy !== null}>
          {picked === amount && sending ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              <span className={styles.sendLabel}>Sending…</span>
            </>
          ) : (
            <>
              <span className={styles.sendLabel}>Send</span>
              <Icon d={ICON.arrow} />
            </>
          )}
        </button>
      </form>

      <div className={styles.askFoot}>
        <button type="button" className={styles.skip} onClick={() => go("none")} disabled={busy !== null}>
          {picked === "none" && sending ? "Sending…" : "No budget, just show me offers"}
        </button>
        <button type="button" className={styles.skip} onClick={onStartOver} disabled={busy !== null}>
          Start over
        </button>
      </div>

      {error && <p className={ui.error}>{error}</p>}
      {sending && (
        <p className={styles.askNote} role="status">
          Sending it to shops near you…
        </p>
      )}
    </div>
  );
}

function Review({
  card,
  onCard,
  photos,
  busy,
  error,
  onSend,
  onStartOver,
}: {
  card: Card;
  onCard: (c: Card) => void;
  photos: Photo[];
  busy: null | "reading" | "sending";
  error: string | null;
  onSend: () => void;
  onStartOver: () => void;
}) {
  return (
    <div className={`${styles.composer} ${styles.review}`}>
      <div className={styles.heard}>
        <span className={styles.heardLabel}>
          <Icon d={ICON.spark} />
          We heard
        </span>
        <p className={styles.heardText}>“{card.heard.trim()}”</p>
        {photos.length > 0 && (
          <div className={styles.heardPhotos}>
            {photos.map((p) => (
              /* eslint-disable-next-line @next/next/no-img-element -- local blob preview */
              <img key={p.id} src={p.url} alt="Your photo" />
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className={ui.h2}>{card.sure ? "Check your request" : "Did we get this right?"}</h2>
        <p className={ui.muted}>
          {card.sure
            ? "Change anything you like, then send it to nearby shops."
            : "We weren't sure what you meant. Fix anything we got wrong, then send it to nearby shops."}
        </p>
      </div>

      <div className={styles.fields}>
        <label className={`${ui.field} ${styles.wide}`}>
          Item
          <input className={ui.input} value={card.item} onChange={(e) => onCard({ ...card, item: e.target.value })} />
        </label>
        <label className={`${ui.field} ${styles.wide}`}>
          Details
          <input className={ui.input} value={card.details} onChange={(e) => onCard({ ...card, details: e.target.value })} />
        </label>
        <label className={ui.field}>
          Quantity
          <input
            className={ui.input}
            type="number"
            min={1}
            value={card.quantity}
            onChange={(e) => onCard({ ...card, quantity: Math.max(1, Number(e.target.value) || 1) })}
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
            onChange={(e) => onCard({ ...card, budget_naira: e.target.value ? Number(e.target.value) : null })}
          />
        </label>
        <label className={`${ui.field} ${styles.wide}`}>
          Area
          <input
            className={ui.input}
            placeholder="Anywhere in Calabar"
            value={card.area ?? ""}
            onChange={(e) => onCard({ ...card, area: e.target.value || null })}
          />
        </label>
      </div>

      {error && <p className={ui.error}>{error}</p>}
      <div className={styles.actions}>
        <button className={`${ui.btnPrimary} ${ui.btnLarge}`} onClick={onSend} disabled={busy !== null || !card.item.trim()}>
          {busy === "sending" ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              Sending…
            </>
          ) : (
            "Send to shops"
          )}
        </button>
        <button className={`${ui.btnGhost} ${ui.btnLarge}`} onClick={onStartOver} disabled={busy !== null}>
          Start over
        </button>
      </div>
      {busy === "sending" && (
        <p className={ui.muted}>Sending it to shops near you…</p>
      )}
    </div>
  );
}
