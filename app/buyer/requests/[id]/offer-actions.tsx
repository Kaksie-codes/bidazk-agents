"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { acceptBid, askShopsAgain, updateRequest } from "../../actions";
import { naira } from "@/lib/bidding/price";
import { orderHref } from "@/lib/escrow/stage";
import { possessive } from "@/lib/possessive";
import ui from "../../../app-ui.module.css";
import styles from "./offers.module.css";
import { useLive } from "./live-offers";

export type AcceptOffer = {
  requestId: string;
  bidId: string;
  shopName: string;
  productName: string;
  photo: string | null;
  totalKobo: number;
  /** How many other offers accepting this one will decline. */
  others: number;
  /** Whether payment goes through Stellar escrow in this deployment. */
  escrow: boolean;
};

/**
 * "Accept offer" opens a short confirmation instead of accepting on one tap:
 * accepting closes the request and declines every other shop, so it should
 * be a deliberate choice. Confirming accepts and goes to the order page, where
 * payment happens. Works from the card and from inside the offer panel (a
 * modal opened from a modal stacks on top of it).
 */
export function AcceptButton({ offer, large = true }: { offer: AcceptOffer; large?: boolean }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function openConfirm() {
    setError(null);
    ref.current?.showModal();
  }

  function close() {
    if (!pending) ref.current?.close();
  }

  function accept() {
    setError(null);
    start(async () => {
      const r = await acceptBid(offer.requestId, offer.bidId);
      if (!r.ok) {
        setError(r.error ?? "Something went wrong.");
        return;
      }
      // Inside the transition, so the button stays busy until the order page shows.
      router.push(orderHref(offer.requestId));
    });
  }

  const first = offer.shopName.split(" ")[0];

  return (
    <div className={styles.action}>
      <button className={`${ui.btnPrimary} ${large ? ui.btnLarge : ""}`} onClick={openConfirm} aria-haspopup="dialog">
        Accept offer
      </button>

      <dialog
        ref={ref}
        className={styles.confirm}
        aria-labelledby={`confirm-${offer.bidId}`}
        // Escape while accepting would leave the action running unseen.
        onCancel={(e) => pending && e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation(); // not a click on the offer panel's backdrop
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className={styles.confirmInner}>
          <h2 id={`confirm-${offer.bidId}`} className={styles.confirmTitle}>
            Accept {possessive(offer.shopName)} offer?
          </h2>

          <div className={styles.confirmItem}>
            {offer.photo ? (
              /* eslint-disable-next-line @next/next/no-img-element -- pre-sized product photo */
              <img src={offer.photo} alt="" />
            ) : (
              <span aria-hidden="true">{offer.shopName.charAt(0)}</span>
            )}
            <div>
              <p className={styles.confirmProduct}>{offer.productName}</p>
              <p className={ui.muted}>{offer.shopName}</p>
            </div>
            <strong className={`${ui.money} ${styles.confirmPrice}`}>{naira(offer.totalKobo)}</strong>
          </div>

          <ul className={styles.confirmPoints}>
            {offer.escrow ? (
              <li>
                Next you pay {naira(offer.totalKobo)} into escrow. {first} is paid only after you confirm you have the
                item, and you get it back if they don&apos;t deliver.
              </li>
            ) : (
              <li>Next you pay {naira(offer.totalKobo)} into escrow.</li>
            )}
            {offer.others > 0 && (
              <li>
                The other {offer.others === 1 ? "offer is" : `${offer.others} offers are`} declined and this request
                closes.
              </li>
            )}
          </ul>

          {error && (
            <p className={ui.errorText} role="alert">
              {error}
            </p>
          )}

          <div className={styles.confirmActions}>
            <button type="button" className={ui.btnGhost} onClick={close} disabled={pending}>
              Not yet
            </button>
            <button type="button" className={`${ui.btnPrimary} ${ui.btnLarge}`} onClick={accept} disabled={pending}>
              {pending ? "Accepting…" : "Accept and continue"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function AskAgainButton({ requestId }: { requestId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const live = useLive();
  return (
    <div className={styles.action}>
      <button
        className={ui.btnGhost}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await askShopsAgain(requestId);
            if (r.ok) live.start();
            else setError(r.error ?? "Something went wrong.");
          })
        }
      >
        {pending ? "Asking shops…" : "Ask shops again"}
      </button>
      {error && <span className={ui.errorText}>{error}</span>}
    </div>
  );
}

/**
 * One tap from "nothing fits your budget" to "the closest offer fits". Saves
 * the higher budget through the normal edit, which keeps the offers (a higher
 * budget never raises a price) and re-flags which ones fit.
 */
export function RaiseBudgetButton({
  request,
  toKobo,
}: {
  request: { id: string; item: string; details: string | null; quantity: number; area: string | null };
  toKobo: number;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className={styles.action}>
      <button
        className={ui.btnPrimary}
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await updateRequest(request.id, {
              item: request.item,
              details: request.details ?? "",
              quantity: request.quantity,
              budgetNaira: Math.ceil(toKobo / 100),
              area: request.area,
            });
            if (!r.ok) setError(r.error);
          })
        }
      >
        {pending ? "Saving…" : `Raise my budget to ${naira(toKobo)}`}
      </button>
      {error && <span className={ui.errorText}>{error}</span>}
    </div>
  );
}
