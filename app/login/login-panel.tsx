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
};

export function LoginPanel({ accounts, password }: { accounts: DemoAccount[]; password: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, null);
  const shops = accounts.filter((a) => a.role === "seller");
  // Demo buyers first, then the referee who settles escrow disputes.
  const others = [...accounts.filter((a) => a.role === "buyer"), ...accounts.filter((a) => a.role === "referee")];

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
            <button type="submit" className={`${ui.card} ${styles.shop}`} disabled={pending}>
              <span className={styles.avatar} aria-hidden="true">
                {a.title.charAt(0)}
              </span>
              <span className={styles.shopName}>{a.title}</span>
              <span className={styles.meta}>{a.owner}</span>
              {a.place && <span className={styles.meta}>{a.place}</span>}
              <span className={styles.enter}>Open shop →</span>
            </button>
          </form>
        ))}
      </div>

      <div className={`${ui.card} ${styles.more}`}>
        <div>
          <h2 className={styles.moreTitle}>Recording a walkthrough?</h2>
          <p className={ui.muted}>
            Log in as a fixed demo buyer instead of a fresh guest, or as the referee who settles disputed payments.
            Password for every account:{" "}
            <code className={styles.code}>{password}</code>
          </p>
          <div className={styles.buyers}>
            {others.map((a) => (
              <form key={a.username} action={formAction}>
                <input type="hidden" name="username" value={a.username} />
                <input type="hidden" name="password" value={password} />
                <button type="submit" className={ui.btnGhost} disabled={pending}>
                  {a.title} <span className={styles.meta}>({a.username})</span>
                </button>
              </form>
            ))}
          </div>
        </div>
        <form action={formAction} className={styles.manual}>
          <label className={ui.field}>
            Username
            <input className={ui.input} name="username" autoComplete="username" required />
          </label>
          <label className={ui.field}>
            Password
            <input className={ui.input} name="password" type="password" autoComplete="current-password" required />
          </label>
          <button type="submit" className={ui.btnPrimary} disabled={pending}>
            {pending ? "Logging in…" : "Log in"}
          </button>
        </form>
      </div>
    </div>
  );
}
