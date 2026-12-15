"use client";

import { useState, useSyncExternalStore } from "react";
import ui from "../app-ui.module.css";
import styles from "./store.module.css";

// The page's origin, read in the browser. The server renders without it, so
// hydration never mismatches; the full link appears right after.
const noop = () => () => {};
const useOrigin = () =>
  useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => "",
  );

/**
 * Shares a store link: the phone's share sheet where there is one (WhatsApp,
 * Instagram, SMS), otherwise copies the link. `showUrl` prints the link too,
 * for the shop's own dashboard.
 */
export function ShareLink({ path, title, showUrl = false }: { path: string; title: string; showUrl?: boolean }) {
  const origin = useOrigin();
  const [copied, setCopied] = useState(false);
  const url = origin + path;

  async function share() {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Closed the sheet, or sharing failed: fall through to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <div className={styles.share}>
      {showUrl && (
        <code className={styles.url} title={url}>
          {origin ? url.replace(/^https?:\/\//, "") : path}
        </code>
      )}
      <button type="button" className={ui.btnGhost} onClick={share}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.shareIcon}>
          <path
            fill="currentColor"
            d="M10.6 13.4a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.1 1.1 1.4 1.4 1.1-1.1a2 2 0 0 1 2.9 2.9l-3 3a2 2 0 0 1-2.9 0l-1.4 1.4zm2.8-2.8a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.1-1.1-1.4-1.4-1.1 1.1a2 2 0 0 1-2.9-2.9l3-3a2 2 0 0 1 2.9 0l1.4-1.4z"
          />
        </svg>
        <span aria-live="polite">{copied ? "Link copied" : showUrl ? "Copy link" : "Share store"}</span>
      </button>
    </div>
  );
}
