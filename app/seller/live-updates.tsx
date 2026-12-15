"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { diffPulse, pulseKey, type Pulse, type PulseEvent } from "@/lib/seller/pulse-diff";
import { sellerPulse } from "./live-actions";
import styles from "./seller.module.css";

const EVERY_MS = 4000;
/** How long a changed offer keeps its "Just now" badge, and a toast stays up. */
const FRESH_MS = 15000;
const TOAST_MS = 8000;

const FreshContext = createContext<ReadonlySet<string>>(new Set());

type Toast = PulseEvent & { key: number };

/**
 * Keeps an open shop dashboard current. Every few seconds, while the tab is
 * visible, it asks the server for a small snapshot of the shop's offers and
 * orders (sellerPulse). Only when that differs from the last one does it
 * re-render the page from the server, tell the shop what happened in a toast,
 * and mark the changed offers "Just now".
 *
 * Polling, not a push channel: logins here are Bidazk's own, so Supabase
 * Realtime can't tell which shop a browser belongs to, and a few-second delay
 * is fine for a shop. One request in flight at a time.
 */
export function SellerLive({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [, start] = useTransition();
  const last = useRef<{ key: string; pulse: Pulse } | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick() {
      if (document.visibilityState === "visible") {
        try {
          const next = await sellerPulse();
          const key = pulseKey(next);
          const before = last.current;
          last.current = { key, pulse: next };
          // The first snapshot is the baseline: what the page already shows.
          if (before && before.key !== key && !stopped) {
            const events = diffPulse(before.pulse, next);
            const ids = events.map((e) => e.id);
            const added = events.map((e) => ({ ...e, key: ++counter.current }));
            const keys = added.map((t) => t.key);
            // One transition: the refreshed page, the toasts and the "Just
            // now" badges appear together, so a toast never announces
            // something the page doesn't show yet.
            start(() => {
              router.refresh();
              if (events.length) {
                setFresh((s) => new Set([...s, ...ids]));
                setToasts((t) => [...t, ...added].slice(-3));
              }
            });
            if (events.length) {
              setTimeout(() => setFresh((s) => new Set([...s].filter((id) => !ids.includes(id)))), FRESH_MS);
              setTimeout(() => setToasts((t) => t.filter((x) => !keys.includes(x.key))), TOAST_MS);
            }
          }
        } catch {
          // A failed poll (offline, a deploy) just waits for the next one.
        }
      }
      if (!stopped) timer = setTimeout(tick, EVERY_MS);
    }

    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [router]);

  return (
    <FreshContext.Provider value={fresh}>
      {children}
      <div className={styles.toasts} role="status" aria-live="polite">
        {toasts.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`${styles.toast} ${t.tone === "good" ? styles.toastGood : t.tone === "warn" ? styles.toastWarn : ""}`}
            onClick={() => setToasts((all) => all.filter((x) => x.key !== t.key))}
          >
            <span className={styles.toastDot} aria-hidden="true" />
            <span>{t.text}</span>
          </Link>
        ))}
      </div>
    </FreshContext.Provider>
  );
}

/** "Just now" on an offer that changed while the page was open. */
export function FreshBadge({ id }: { id: string }) {
  const fresh = useContext(FreshContext);
  if (!fresh.has(id)) return null;
  return <span className={styles.freshBadge}>Just now</span>;
}
