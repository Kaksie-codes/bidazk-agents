import Link from "next/link";
import { naira } from "@/lib/bidding/price";
import type { ShopBid } from "./data";
import { Icon } from "./icons";
import { FreshBadge } from "./live-updates";
import styles from "./seller.module.css";

const STATUS = {
  offered: { label: "Waiting for buyer", cls: styles.offerWaiting },
  accepted: { label: "Accepted", cls: styles.offerWon },
  declined: { label: "Not chosen", cls: styles.offerLost },
} as const;

function ago(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.round(hours / 24)} d ago`;
}

/** Offers the agent made, each as the short conversation it was: the buyer's
 *  request in a sky bubble, the agent's reply in a violet one, like the chat
 *  scenes on the landing page. The status colours the card's edge. */
export function OfferList({ bids }: { bids: ShopBid[] }) {
  return (
    <ul className={styles.feed}>
      {bids.map((b) => {
        const status = STATUS[b.status];
        const qty = b.reasoning.quantity;
        const budget = b.requests.budget_kobo;
        const c = b.reasoning.counter;
        return (
          <li key={b.id} className={`${styles.offer} ${status.cls}`}>
            <div className={styles.offerHead}>
              <span className={styles.offerStatus}>
                <span className={styles.offerDot} aria-hidden="true" />
                {status.label}
              </span>
              <span className={styles.offerWhen}>
                <FreshBadge id={b.id} />
                {ago(b.created_at)}
              </span>
            </div>

            {/* The buyer's side. */}
            <div className={styles.ask}>
              <span className={styles.askAvatar} aria-hidden="true">
                <Icon name="buyer" />
              </span>
              <div className={styles.askBubble}>
                <span className={styles.askLabel}>A buyer nearby asked for</span>
                <p className={styles.askItem}>
                  {qty > 1 ? `${qty} × ` : ""}
                  {b.requests.item}
                  {b.requests.details && <span className={styles.askDetails}> · {b.requests.details}</span>}
                </p>
                <span className={styles.askChips}>
                  <span className={styles.askChip}>{budget ? `Budget ${naira(budget)}` : "No budget given"}</span>
                  {b.requests.area && <span className={styles.askChip}>{b.requests.area}</span>}
                </span>
              </div>
            </div>

            {/* The agent's reply. */}
            <div className={styles.reply}>
              <div className={styles.replyBubble}>
                <span className={styles.replyLabel}>
                  <Icon name="spark" /> Your agent offered
                </span>
                <div className={styles.replyProduct}>
                  <span className={styles.replyThumb}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {b.products.images[0] && <img src={b.products.images[0]} alt="" loading="lazy" />}
                  </span>
                  <Link className={styles.replyName} href={`/seller/stock/${b.products.id}`}>
                    {b.products.name}
                  </Link>
                  <strong className={styles.replyPrice}>{naira(c ? c.before_kobo : b.reasoning.total_kobo)}</strong>
                </div>
                <p className={styles.replyMsg}>“{b.message}”</p>
              </div>
              <span className={styles.replyAvatar} aria-hidden="true">
                <Icon name="spark" />
              </span>
            </div>

            {/* The buyer's counter and how the agent answered it. */}
            {c && (
              <>
                <div className={styles.ask}>
                  <span className={styles.askAvatar} aria-hidden="true">
                    <Icon name="buyer" />
                  </span>
                  <div className={styles.askBubble}>
                    <span className={styles.askLabel}>The buyer countered</span>
                    <p className={styles.askItem}>{naira(c.asked_kobo)}</p>
                  </div>
                </div>
                <div className={styles.reply}>
                  <div className={styles.replyBubble}>
                    <span className={styles.replyLabel}>
                      <Icon name="spark" />{" "}
                      {c.outcome === "agreed"
                        ? `Your agent agreed · ${naira(c.total_kobo)}`
                        : c.outcome === "best"
                          ? `Your agent came down to ${naira(c.total_kobo)}`
                          : "Your agent declined"}
                    </span>
                    <p className={styles.replyMsg}>“{c.reply}”</p>
                  </div>
                  <span className={styles.replyAvatar} aria-hidden="true">
                    <Icon name="spark" />
                  </span>
                </div>
              </>
            )}

            <details className={styles.why}>
              <summary>How it set the price</summary>
              <ol>
                {b.reasoning.steps.map((s, i) => (
                  <li key={i}>
                    <strong>{s.rule}</strong>
                    <span>{s.detail}</span>
                  </li>
                ))}
              </ol>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
