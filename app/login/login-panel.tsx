"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import styles from "./login.module.css";

export type DemoAccount = {
  username: string;
  role: "buyer" | "seller";
  title: string;
  subtitle: string;
};

export function LoginPanel({ accounts, password }: { accounts: DemoAccount[]; password: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, null);

  const buyers = accounts.filter((a) => a.role === "buyer");
  const sellers = accounts.filter((a) => a.role === "seller");

  // Each card is its own small form posting the shown credentials, so logging
  // in goes through exactly the same password check as typing them would.
  const card = (a: DemoAccount) => (
    <form key={a.username} action={formAction}>
      <input type="hidden" name="username" value={a.username} />
      <input type="hidden" name="password" value={password} />
      <button type="submit" className={styles.card} disabled={pending}>
        <span className={styles.cardTitle}>{a.title}</span>
        <span className={styles.cardSub}>{a.subtitle}</span>
        <span className={styles.cardUser}>
          username: <code>{a.username}</code>
        </span>
      </button>
    </form>
  );

  return (
    <div className={styles.panel}>
      {state?.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}

      <section>
        <h2>Buy something</h2>
        <div className={styles.grid}>{buyers.map(card)}</div>
      </section>

      <section>
        <h2>Run a shop</h2>
        <div className={styles.grid}>{sellers.map(card)}</div>
      </section>

      <section>
        <h2>Or type the details</h2>
        <form action={formAction} className={styles.manual}>
          <label>
            Username
            <input name="username" autoComplete="username" required />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button type="submit" className={styles.primary} disabled={pending}>
            {pending ? "Logging in…" : "Log in"}
          </button>
        </form>
      </section>
    </div>
  );
}
