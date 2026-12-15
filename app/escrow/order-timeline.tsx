import { explorer } from "@/lib/stellar/config";
import type { OrderEvent } from "@/lib/escrow/orders";
import styles from "./escrow.module.css";

const LABEL: Record<string, string> = {
  paid: "Paid into escrow",
  mark_delivered: "Shop marked it delivered",
  confirm: "Buyer released the payment",
  dispute: "Buyer reported a problem",
  cancel: "Shop cancelled; buyer refunded",
  claim_release: "Released after the check window",
  claim_refund: "Refunded after the delivery deadline",
  resolve: "Referee settled the dispute",
};

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });

/** Every step of an order, each linked to its transaction on Stellar. */
export function OrderTimeline({ events, contractId }: { events: OrderEvent[]; contractId?: string }) {
  if (!events.length) return null;
  return (
    <details className={styles.timeline}>
      <summary>
        On Stellar: {events.length} {events.length === 1 ? "step" : "steps"}
      </summary>
      <ol>
        {events.map((e) => (
          <li key={e.tx}>
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.event}>{LABEL[e.action] ?? e.action}</span>
            <span className={styles.when}>{time(e.at)}</span>
            <a href={explorer.tx(e.tx)} target="_blank" rel="noreferrer" className={styles.txLink}>
              View transaction ↗
            </a>
          </li>
        ))}
      </ol>
      {contractId && (
        <a href={explorer.contract(contractId)} target="_blank" rel="noreferrer" className={styles.txLink}>
          The escrow contract on Stellar ↗
        </a>
      )}
    </details>
  );
}
