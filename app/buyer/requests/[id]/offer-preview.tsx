"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./offers.module.css";

/* Opens one offer in full: a panel from the right on desktop, a sheet from
   the bottom on phones. A native <dialog> gives focus trapping, Escape to
   close and an inert page behind it. The trigger's ::after stretches over
   the whole card, so a click anywhere on the card opens it, while the card's
   own buttons (Accept) sit above it and still work.

   The content is rendered on the server and passed in. */
export function OfferPreview({
  label,
  status,
  detail,
  actions,
}: {
  /** Accessible name, e.g. "Bassey Mobile Hub's offer". */
  label: string;
  status: "offered" | "accepted" | "declined";
  detail: ReactNode;
  actions: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const firstStatus = useRef(status);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Focus the panel, not its first button, so the close button does not
      // open with a focus ring. Tab still reaches it.
      dialog.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Accepting from inside the panel: close it, so the buyer sees the payment
  // step that appears on the card.
  useEffect(() => {
    if (status !== firstStatus.current) setOpen(false);
  }, [status]);

  return (
    <>
      <button type="button" className={styles.open} onClick={() => setOpen(true)} aria-haspopup="dialog">
        View details
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9.3 5.3 15 11l-5.7 5.7-1.4-1.4L12.2 11 7.9 6.7l1.4-1.4z" fill="currentColor" />
        </svg>
        <span className={styles.srOnly}> for {label}</span>
      </button>

      <dialog
        ref={ref}
        className={styles.panel}
        aria-label={label}
        tabIndex={-1}
        onClose={() => setOpen(false)}
        // A click on the backdrop lands on the <dialog> itself.
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
      >
        {/* Always rendered, so the panel still has its content while it slides out. */}
        <div className={styles.panelInner}>
          <div className={styles.panelBar}>
            <span className={styles.grabber} aria-hidden="true" />
            <button type="button" className={styles.close} onClick={() => setOpen(false)} aria-label="Close">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
          <div className={styles.panelBody}>{detail}</div>
          <div className={styles.panelActions}>{actions}</div>
        </div>
      </dialog>
    </>
  );
}
