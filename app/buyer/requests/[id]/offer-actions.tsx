"use client";

import { useState, useTransition } from "react";
import { acceptBid, askShopsAgain } from "../../actions";
import ui from "../../../app-ui.module.css";
import styles from "./offers.module.css";

export function AcceptButton({ requestId, bidId }: { requestId: string; bidId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className={styles.action}>
      <button
        className={`${ui.btnPrimary} ${ui.btnLarge}`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await acceptBid(requestId, bidId);
            if (!r.ok) setError(r.error ?? "Something went wrong.");
          })
        }
      >
        {pending ? "Accepting…" : "Accept offer"}
      </button>
      {error && <span className={ui.errorText}>{error}</span>}
    </div>
  );
}

export function AskAgainButton({ requestId }: { requestId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className={styles.action}>
      <button
        className={ui.btnGhost}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await askShopsAgain(requestId);
            if (!r.ok) setError(r.error ?? "Something went wrong.");
          })
        }
      >
        {pending ? "Asking shops…" : "Ask shops again"}
      </button>
      {error && <span className={ui.errorText}>{error}</span>}
    </div>
  );
}
