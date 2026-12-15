"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { settle } from "../escrow/actions";
import ui from "../app-ui.module.css";
import styles from "./referee.module.css";

const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;

/** The referee picks how much goes back to the buyer; the rest goes to the
 *  shop. The contract can't send it anywhere else. */
export function ResolveForm({ orderId, amountKobo }: { orderId: string; amountKobo: number }) {
  const router = useRouter();
  const [pct, setPct] = useState(50);
  const [busy, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message?: string; error?: string } | null>(null);
  // Whole naira, so the split always adds up to the total exactly.
  const buyerKobo = Math.round((amountKobo * pct) / 100 / 100) * 100;

  return (
    <div className={styles.resolve}>
      <label className={styles.split} htmlFor={`share-${orderId}`}>
        <span>
          Back to the buyer <b>{naira(buyerKobo)}</b>
        </span>
        <span>
          To the shop <b>{naira(amountKobo - buyerKobo)}</b>
        </span>
      </label>
      <input
        id={`share-${orderId}`}
        className={styles.range}
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        onChange={(e) => setPct(Number(e.target.value))}
      />
      <div className={styles.resolveFoot}>
        <span className={ui.muted}>{pct}% to the buyer</span>
        <button
          className={ui.btnPrimary}
          disabled={busy}
          onClick={() => {
            if (!window.confirm(`Send ${naira(buyerKobo)} to the buyer and ${naira(amountKobo - buyerKobo)} to the shop? This is final.`)) return;
            start(async () => {
              setResult(await settle(orderId, buyerKobo));
              router.refresh();
            });
          }}
        >
          {busy ? "Settling on Stellar…" : "Settle dispute"}
        </button>
      </div>
      {result && (
        <p className={result.ok ? ui.ok : ui.errorText} role="status">
          {result.ok ? result.message : result.error}
        </p>
      )}
    </div>
  );
}
