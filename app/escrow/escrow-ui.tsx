"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DealAction } from "@/lib/stellar/escrow";
import { payIntoEscrow, takeStep, topUp } from "./actions";
import ui from "../app-ui.module.css";
import styles from "./escrow.module.css";

const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;

/** Ledger time trails the wall clock; time-gated steps unlock this much later
 *  so the contract never refuses them. Matches LEDGER_SLACK_SECS. */
const SLACK_MS = 8_000;

// A one-second clock shared by every countdown. The server renders with no
// clock (0), so nothing time-based mismatches during hydration.
const clock = {
  subscribe(notify: () => void) {
    const id = setInterval(notify, 1000);
    return () => clearInterval(id);
  },
  now: () => Math.floor(Date.now() / 1000) * 1000,
  server: () => 0,
};
const useNow = () => useSyncExternalStore(clock.subscribe, clock.now, clock.server);

function left(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m}:${String(s % 60).padStart(2, "0")}`;
}

const at = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

type Result = { ok: boolean; message?: string; error?: string };

function Feedback({ result }: { result: Result | null }) {
  if (!result) return null;
  return (
    <p className={result.ok ? ui.ok : ui.errorText} role="status">
      {result.ok ? result.message : result.error}
    </p>
  );
}

// ---------------------------------------------------------------- buyer: pay

export function PayPanel({
  bidId,
  amountKobo,
  balanceKobo,
  shopName,
  confirming,
}: {
  bidId: string;
  amountKobo: number;
  balanceKobo: number;
  shopName: string;
  /** An earlier payment is still being confirmed on-chain. */
  confirming: boolean;
}) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [doing, setDoing] = useState<"topup" | "pay" | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const funded = balanceKobo >= amountKobo;

  function run(kind: "topup" | "pay") {
    setDoing(kind);
    setResult(null);
    start(async () => {
      const r = await (kind === "topup" ? topUp(bidId) : payIntoEscrow(bidId));
      setResult(r);
      setDoing(null);
      router.refresh();
    });
  }

  return (
    <div className={styles.pay}>
      <div className={styles.payHead}>
        <span className={styles.lock} aria-hidden="true">
          <LockIcon />
        </span>
        <div>
          <h4 className={styles.payTitle}>Pay safely with escrow</h4>
          <p className={styles.payLede}>
            Your {naira(amountKobo)} waits in a Stellar smart contract. {shopName} is paid only when you confirm you got
            the item. If they don&apos;t deliver in time, you get it back.
          </p>
        </div>
      </div>

      <ol className={styles.paySteps}>
        <li className={funded ? styles.stepDone : ""}>
          <span className={styles.stepNum}>{funded ? "✓" : "1"}</span>
          <div className={styles.stepBody}>
            <strong>Add money to your Bidazk wallet</strong>
            <span>
              In your wallet: <b>{naira(balanceKobo)}</b>
              {!funded && <> · needs {naira(amountKobo - balanceKobo)} more</>}
            </span>
          </div>
          {!funded && (
            <button className={ui.btnGhost} disabled={busy} onClick={() => run("topup")}>
              {doing === "topup" ? "Waiting for the bank…" : `Transfer ${naira(amountKobo - balanceKobo)} (demo bank)`}
            </button>
          )}
        </li>
        <li>
          <span className={styles.stepNum}>2</span>
          <div className={styles.stepBody}>
            <strong>Pay into escrow</strong>
            <span>Takes about 10 seconds to confirm on Stellar.</span>
          </div>
          <button className={ui.btnPrimary} disabled={busy || !funded} onClick={() => run("pay")}>
            {doing === "pay" || confirming ? "Paying on Stellar…" : `Pay ${naira(amountKobo)}`}
          </button>
        </li>
      </ol>

      <Feedback result={result} />
      <p className={styles.fine}>
        Demo: the bank transfer is simulated and the wallet holds tNGN, Bidazk&apos;s test naira on Stellar testnet (1
        tNGN = ₦1). Production uses a real naira stablecoin.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- both sides: the deal

type Status = "paying" | "funded" | "delivered" | "disputed" | "released" | "refunded" | "cancelled" | "resolved";

export type DealProps = {
  orderId: string;
  side: "buyer" | "shop";
  status: Status;
  amountKobo: number;
  buyerRefundKobo: number;
  deliveryDeadline: string | null;
  inspectionEnds: string | null;
  /** The other party: the shop's name for the buyer, the buyer's for the shop. */
  other: string;
};

type Button = { action: DealAction; label: string; primary?: boolean; confirm?: string };

export function DealSteps(p: DealProps) {
  const router = useRouter();
  const now = useNow();
  const [busy, start] = useTransition();
  const [doing, setDoing] = useState<DealAction | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const deadline = p.deliveryDeadline ? new Date(p.deliveryDeadline).getTime() : 0;
  const checkEnds = p.inspectionEnds ? new Date(p.inspectionEnds).getTime() : 0;
  const ticking = now > 0;
  const deliveryOver = ticking && now >= deadline + SLACK_MS;
  const checkOver = ticking && now >= checkEnds + SLACK_MS;
  const buyer = p.side === "buyer";
  const amount = naira(p.amountKobo);

  let tone: "wait" | "good" | "warn" | "done" = "wait";
  let title = "";
  let detail = "";
  let timer: { label: string; ms: number } | null = null;
  const buttons: Button[] = [];

  switch (p.status) {
    case "paying":
      title = "Confirming the payment on Stellar…";
      break;
    case "funded":
      title = `${amount} held in escrow`;
      if (!deliveryOver) {
        timer = { label: "Delivery due in", ms: deadline - now };
        detail = buyer
          ? `${p.other} must deliver by ${at(p.deliveryDeadline!)}. If they don't, you can take your money back.`
          : `Deliver to ${p.other} by ${at(p.deliveryDeadline!)}, then mark it delivered. Miss it and the buyer can take the money back.`;
        if (buyer) buttons.push({ action: "confirm", label: `I have it: release ${amount}` });
        else
          buttons.push(
            { action: "mark_delivered", label: "Mark as delivered", primary: true },
            { action: "cancel", label: "Cancel and refund", confirm: "Cancel this order? The buyer gets all their money back." },
          );
      } else {
        tone = "warn";
        detail = buyer
          ? `${p.other} didn't mark it delivered in time. Your money can come back to you now.`
          : "The delivery deadline passed, so the buyer can take their money back.";
        buttons.push(
          buyer
            ? { action: "claim_refund", label: `Get my ${amount} back`, primary: true }
            : { action: "claim_refund", label: "Return the buyer's money" },
        );
        if (buyer) buttons.push({ action: "confirm", label: `I have it anyway: release ${amount}` });
      }
      break;
    case "delivered":
      if (!checkOver) {
        tone = "good";
        title = buyer ? "Delivered. Check your item" : "Delivered. The buyer is checking it";
        timer = { label: buyer ? "Time to check" : "Paid to you in", ms: checkEnds - now };
        detail = buyer
          ? `Release the payment if all is well, or report a problem before ${at(p.inspectionEnds!)}. After that, ${p.other} is paid automatically.`
          : `If ${p.other} reports no problem by ${at(p.inspectionEnds!)}, the ${amount} is yours.`;
        if (buyer)
          buttons.push(
            { action: "confirm", label: `All good: release ${amount}`, primary: true },
            {
              action: "dispute",
              label: "Report a problem",
              confirm: "Report a problem? The money stays locked until the Bidazk referee settles it.",
            },
          );
      } else {
        tone = "good";
        title = "The check window is over";
        detail = buyer ? `No problem was reported, so ${p.other} gets paid.` : "No problem was reported. Collect your payment.";
        buttons.push({ action: "claim_release", label: buyer ? `Release ${amount} to the shop` : `Collect ${amount}`, primary: !buyer });
      }
      break;
    case "disputed":
      tone = "warn";
      title = "Problem reported";
      detail = "The money stays locked in the contract until the Bidazk referee settles it between buyer and shop.";
      break;
    case "released":
      tone = "done";
      title = buyer ? `Paid to ${p.other}` : `${amount} paid to you`;
      detail = buyer ? "Order complete. The shop has the money." : "Order complete. It's in your wallet.";
      break;
    case "refunded":
      tone = "done";
      title = buyer ? `${amount} back in your wallet` : "Refunded to the buyer";
      detail = "The delivery deadline passed without delivery.";
      break;
    case "cancelled":
      tone = "done";
      title = buyer ? `Cancelled. ${amount} back in your wallet` : "Cancelled. The buyer was refunded";
      detail = buyer ? `${p.other} couldn't fulfil the order.` : "You cancelled before delivery.";
      break;
    case "resolved": {
      tone = "done";
      const back = naira(p.buyerRefundKobo);
      const paid = naira(p.amountKobo - p.buyerRefundKobo);
      title = "Settled by the referee";
      detail = buyer ? `${back} back to you, ${paid} to ${p.other}.` : `${paid} to you, ${back} back to the buyer.`;
      break;
    }
  }

  function run(b: Button) {
    if (b.confirm && !window.confirm(b.confirm)) return;
    setDoing(b.action);
    setResult(null);
    start(async () => {
      const r = await takeStep(p.orderId, b.action);
      setResult(r);
      setDoing(null);
      router.refresh();
    });
  }

  return (
    <div className={`${styles.deal} ${styles[tone]}`}>
      <div className={styles.dealTop}>
        <div className={styles.dealText}>
          <strong>{title}</strong>
          {detail && <span>{detail}</span>}
        </div>
        {timer && (
          <div className={styles.timer}>
            <span>{timer.label}</span>
            <b>{ticking ? left(timer.ms) : "…"}</b>
          </div>
        )}
      </div>
      {buttons.length > 0 && (
        <div className={styles.dealButtons}>
          {buttons.map((b) => (
            <button
              key={b.action + b.label}
              className={b.primary ? ui.btnPrimary : ui.btnGhost}
              disabled={busy || !ticking}
              onClick={() => run(b)}
            >
              {doing === b.action ? "Confirming on Stellar…" : b.label}
            </button>
          ))}
        </div>
      )}
      <Feedback result={result} />
    </div>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3H9zm3 4a2 2 0 0 1 1 3.7V19h-2v-1.3A2 2 0 0 1 12 14z"
      />
    </svg>
  );
}
