"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/* Voice input for the ask box.
   Where the browser has speech recognition (Chrome, Edge, Safari), words are
   typed into the box live as the buyer talks. Elsewhere (Firefox) we record a
   clip and Gemini transcribes it on the server. */

export const MAX_VOICE_SECONDS = 60;

// The browser's speech recognition. Not in TypeScript's DOM types everywhere,
// so just the parts used here.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noSubscribe = () => () => {};

/** True where live dictation works. Assumed true while server rendering. */
export function useCanDictate(): boolean {
  return useSyncExternalStore(noSubscribe, () => getRecognition() !== null, () => true);
}

export const joinWords = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" ");

/** Seconds since start, and a call to `onLimit` at MAX_VOICE_SECONDS. */
function useClock() {
  const [seconds, setSeconds] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  function begin(onLimit: () => void) {
    setSeconds(0);
    const startedAt = Date.now();
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(s);
      if (s >= MAX_VOICE_SECONDS) onLimit();
    }, 250);
  }

  function end() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }

  return { seconds, begin, end };
}

/** Live speech-to-text. Final words go to `onText`; words still being guessed are `interim`. */
export function useDictation(onText: (t: string) => void, onError: (e: string | null) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const clock = useClock();
  const rec = useRef<Recognition | null>(null);
  // True while the buyer wants to keep talking. Chrome ends a session after a
  // pause even in continuous mode, so onend restarts it until this is false.
  const wanted = useRef(false);
  // Words confirmed so far, across restarts. New words are added to them.
  const committed = useRef("");

  // Drop the mic without firing callbacks if the page goes away.
  useEffect(
    () => () => {
      wanted.current = false;
      const r = rec.current;
      if (r) {
        r.onresult = r.onerror = r.onend = null;
        r.abort();
      }
    },
    [],
  );

  function finish() {
    clock.end();
    rec.current = null;
    setInterim("");
    setListening(false);
  }

  /** `base` is the text already in the box; dictated words are added after it. */
  function start(base: string) {
    const Ctor = getRecognition();
    if (!Ctor) return;
    onError(null);
    committed.current = base.trim();

    const r = new Ctor();
    r.lang = "en-NG";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) committed.current = joinWords(committed.current, res[0].transcript);
        else live += res[0].transcript;
      }
      onText(committed.current);
      setInterim(live.trim());
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      wanted.current = false;
      onError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Allow microphone access to speak your request."
          : "Couldn't hear you just now. Try again, or type it.",
      );
    };
    r.onend = () => {
      if (wanted.current) {
        try {
          r.start();
          return;
        } catch {
          // fall through and finish
        }
      }
      finish();
    };

    try {
      r.start();
    } catch {
      onError("Couldn't start the microphone. Try again, or type it.");
      return;
    }
    wanted.current = true;
    rec.current = r;
    setListening(true);
    clock.begin(stop);
  }

  // stop() (not abort) lets the last words land; onend then calls finish().
  function stop() {
    wanted.current = false;
    clock.end();
    rec.current?.stop();
  }

  return { listening, interim, seconds: clock.seconds, start, stop };
}

/** Records a voice clip, for browsers without live dictation. */
export function useClipRecorder(onClip: (b: Blob) => void, onError: (e: string | null) => void) {
  const [recording, setRecording] = useState(false);
  const clock = useClock();
  const recorder = useRef<MediaRecorder | null>(null);

  useEffect(
    () => () => {
      const r = recorder.current;
      if (r?.state === "recording") {
        r.onstop = null;
        r.stop();
        r.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );

  async function start() {
    onError(null);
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
      onClip(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    };
    rec.start();
    recorder.current = rec;
    setRecording(true);
    clock.begin(stop);
  }

  function stop() {
    clock.end();
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
    setRecording(false);
  }

  return { recording, seconds: clock.seconds, start, stop };
}
