"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { ASKING_MAX_MS, HARD_LIMIT_MS, type LivePhase } from "./live-timing";

/* Live bidding. Shops' agents run in the background after a request is sent
   (or edited, or re-asked), and each saves its offer when it's done. While
   that is happening this page re-renders on the server again and again, so
   offers appear one by one as they land.

   Refreshes run one after another, never overlapping: the next starts 1 s
   after the last one finished. Firing on a fixed timer instead would start a
   new refresh while the previous was still rendering, and the router drops a
   superseded refresh, so slow renders would never show.

   There is no "agents finished" flag in the database yet, so the page works
   from a hard limit instead: background work can't outlive the route's 60 s
   maxDuration, so no offer can land later than 60 s after the ask.
   - "asking": refresh about every second, with the live badge, until offers
     settle (10 s with no change) or 40 s pass.
   - "trailing": no badge, a quiet refresh every 4 s until 60 s, so a slow
     shop (one whose agent had to retry) still appears.
   A requests.bidding_status column set by the agent run would replace this;
   see the note in actions.ts. */

const QUIET_MS = 10_000;
const ASKING_GAP_MS = 1000;
const TRAILING_GAP_MS = 4000;

type Live = {
  asking: boolean;
  /** The offers on screen were replaced on the server (an edit) and the page hasn't caught up yet. */
  stale: boolean;
  /** Shops are answering again. `replaced`: the current offers were cleared. */
  start: (replaced?: boolean) => void;
};
const LiveContext = createContext<Live>({ asking: false, stale: false, start: () => {} });

export const useLive = () => useContext(LiveContext);

export function LiveOffers({
  initialPhase,
  askedAt,
  signature,
  children,
}: {
  /** Worked out on the server from how long ago the request was sent. */
  initialPhase: LivePhase;
  /** When the request was sent (ms since epoch): the clock both phases run on. */
  askedAt: number;
  /** Changes whenever the offers change (ids and statuses), to tell when they settle. */
  signature: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<LivePhase>(initialPhase);
  const [refreshing, startRefresh] = useTransition();
  const since = useRef(askedAt);
  const changedAt = useRef(0);
  const offers = useRef(signature);
  // The offers that were on screen when an edit cleared them: hidden until
  // a refresh brings different ones, so they don't linger under "Asking".
  const [staleSignature, setStaleSignature] = useState<string | null>(null);
  const stale = staleSignature !== null && signature === staleSignature;

  // An edit or "Ask shops again": shops answer afresh, from now.
  const start = useCallback((replaced = false) => {
    since.current = changedAt.current = Date.now();
    if (replaced) setStaleSignature(offers.current);
    setPhase("asking");
  }, []);

  // Note each time the offers change, for the "settled" check.
  useEffect(() => {
    if (signature !== offers.current) {
      offers.current = signature;
      changedAt.current = Date.now();
    }
  }, [signature]);

  // One refresh at a time: wait for the last to finish, pause, go again.
  useEffect(() => {
    if (phase === "idle" || refreshing) return;
    if (!changedAt.current) changedAt.current = Date.now();
    const timer = setTimeout(
      () => {
        const now = Date.now();
        const elapsed = now - since.current;
        if (elapsed >= HARD_LIMIT_MS) return setPhase("idle");
        const settled = offers.current !== "" && now - changedAt.current >= QUIET_MS;
        if (phase === "asking" && (settled || elapsed >= ASKING_MAX_MS)) setPhase("trailing");
        startRefresh(() => router.refresh());
      },
      phase === "asking" ? ASKING_GAP_MS : TRAILING_GAP_MS,
    );
    return () => clearTimeout(timer);
  }, [phase, refreshing, router]);

  return <LiveContext.Provider value={{ asking: phase === "asking", stale, start }}>{children}</LiveContext.Provider>;
}

/** Shows one of two server-rendered branches, depending on whether shops are still answering. */
export function WhileAsking({ children, otherwise = null }: { children: ReactNode; otherwise?: ReactNode }) {
  return <>{useLive().asking ? children : otherwise}</>;
}

/** Hides content built from offers an edit has just replaced, until fresh ones arrive. */
export function UnlessStale({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  return <>{useLive().stale ? fallback : children}</>;
}
