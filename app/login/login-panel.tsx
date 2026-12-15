"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import ui from "../app-ui.module.css";
import styles from "./login.module.css";

export type DemoAccount = {
  username: string;
  role: "buyer" | "seller" | "referee";
  title: string;
  owner: string;
  place: string | null;
  /** Shops only: up to three product photos, items in stock, categories (most stocked first). */
  photos: string[];
  items: number;
  categories: string[];
};

// Each shop gets one of the site's four panel tints for its logo, picked from
// its name so a shop keeps the same colour on every visit.
const TINTS = ["green", "sky", "blush", "sand"] as const;
const tintFor = (name: string) => TINTS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.length];

/** "Ita Tokunbo Store" → "IT", "Mama Ekaette Home Appliances" → "ME". */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

export function LoginPanel({ accounts, password }: { accounts: DemoAccount[]; password: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, null);
  const shops = accounts.filter((a) => a.role === "seller");
  // The referee settles disputed escrow payments. Buyers need no login:
  // asking for something makes them a guest account.
  const referee = accounts.find((a) => a.role === "referee");

  // Each card is its own small form posting the shown credentials, so logging
  // in goes through exactly the same password check as typing them would.
  return (
    <div className={styles.panel}>
      {state?.error && (
        <p className={ui.error} role="alert">
          {state.error}
        </p>
      )}

      <div className={styles.grid}>
        {shops.map((a) => (
          <form key={a.username} action={formAction}>
            <input type="hidden" name="username" value={a.username} />
            <input type="hidden" name="password" value={password} />
            <button type="submit" className={styles.shop} disabled={pending}>
              {/* The shop's shelf: its own product photos. */}
              <span className={`${styles.cover} ${styles[`cover${Math.min(a.photos.length, 3)}`]}`} aria-hidden="true">
                {a.photos.map((src) => (
                  /* eslint-disable-next-line @next/next/no-img-element -- pre-sized product photos */
                  <img key={src} src={src} alt="" loading="lazy" />
                ))}
              </span>

              <span className={styles.body}>
                <span className={`${styles.logo} ${styles[tintFor(a.title)]}`} aria-hidden="true">
                  {initials(a.title)}
                </span>
                <span className={styles.shopName}>{a.title}</span>
                <span className={styles.owner}>Run by {a.owner}</span>
                {a.place && (
                  <span className={styles.place}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
                      />
                    </svg>
                    {a.place}
                  </span>
                )}
                {a.categories.length > 0 && (
                  <span className={styles.tags}>
                    {a.categories.slice(0, 2).map((c) => (
                      <span key={c} className={styles.tag}>
                        {c}
                      </span>
                    ))}
                  </span>
                )}
                <span className={styles.foot}>
                  <span className={styles.items}>
                    <b>{a.items}</b> {a.items === 1 ? "item" : "items"} in stock
                  </span>
                  <span className={styles.enter}>
                    Open shop <span aria-hidden="true">→</span>
                  </span>
                </span>
              </span>
            </button>
          </form>
        ))}
      </div>

      {referee && (
        <form action={formAction} className={styles.referee}>
          <input type="hidden" name="username" value={referee.username} />
          <input type="hidden" name="password" value={password} />
          Settling a dispute?
          <button type="submit" className={styles.refereeLink} disabled={pending}>
            Log in as the referee
          </button>
        </form>
      )}
    </div>
  );
}
