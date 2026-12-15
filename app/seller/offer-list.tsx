import Link from "next/link";
import { naira } from "@/lib/bidding/price";
import type { ShopBid } from "./data";
import { Icon } from "./icons";
import styles from "./seller.module.css";

const STATUS = {
  offered: { label: "Waiting for buyer", cls: styles.chip },
  accepted: { label: "Accepted", cls: `${styles.chip} ${styles.chipGreen}` },
  declined: { label: "Not chosen", cls: styles.chip },
} as const;

function ago(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.round(hours / 24)} d ago`;
}

/** Offers the agent made, styled like the landing page's bid feed: the buyer's
 *  request on top, the agent's offer underneath on the violet agent tint. */
export function OfferList({ bids }: { bids: ShopBid[] }) {
  return (
    <ul className={styles.feed}>
      {bids.map((b) => {
        const status = STATUS[b.status];
        const qty = b.reasoning.quantity;
        return (
          <li key={b.id} className={styles.feedCard}>
            <div className={styles.feedHead}>
              <div>
                <span className={styles.feedAsk}>A buyer asked for</span>
                <p className={styles.feedRequest}>
                  {qty > 1 ? `${qty} × ` : ""}
                  {b.requests.item}
                </p>
                <p className={styles.feedMeta}>
                  {b.requests.details && <span>{b.requests.details}</span>}
                  <span>{b.requests.budget_kobo ? `Budget ${naira(b.requests.budget_kobo)}` : "No budget given"}</span>
                  {b.requests.area && <span>{b.requests.area}</span>}
                  <span>{ago(b.created_at)}</span>
                </p>
              </div>
              <span className={status.cls}>{status.label}</span>
            </div>
            <div className={styles.feedBody}>
              <span className={styles.feedThumb}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.products.images[0] && <img src={b.products.images[0]} alt="" loading="lazy" />}
              </span>
              <div className={styles.feedText}>
                <div className={styles.feedTop}>
                  <Link className={styles.feedProduct} href={`/seller/stock/${b.products.id}`}>
                    {b.products.name}
                  </Link>
                  <span className={styles.feedPrice}>{naira(b.reasoning.total_kobo)}</span>
                </div>
                <span className={styles.feedAgent}>
                  <Icon name="spark" /> Your agent said
                </span>
                <p className={styles.feedMsg}>“{b.message}”</p>
                <details className={styles.why}>
                  <summary>How it set the price</summary>
                  <ol>
                    {b.reasoning.steps.map((s, i) => (
                      <li key={i}>
                        <strong>{s.rule}:</strong> {s.detail}
                      </li>
                    ))}
                  </ol>
                </details>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
