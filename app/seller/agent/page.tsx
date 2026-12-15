import type { Metadata } from "next";
import Link from "next/link";
import { requireSeller } from "@/lib/auth/dal";
import SectionLabel from "../../section-label";
import { getShop, getShopBids, type ShopBid } from "../data";
import { Icon } from "../icons";
import { OfferList } from "../offer-list";
import { AgentControls } from "../seller-forms";
import styles from "../seller.module.css";

export const metadata: Metadata = { title: "Sales agent · Your shop · Bidazk" };

// One page for the agent: its controls (top bar) and everything it has
// offered (feed). Sellers think "what is my agent doing, and how is it set up?",
// so the cause and the result sit side by side.
const FILTERS: { key: string; label: string; status?: ShopBid["status"] }[] = [
  { key: "all", label: "All" },
  { key: "waiting", label: "Waiting for buyer", status: "offered" },
  { key: "accepted", label: "Accepted", status: "accepted" },
  { key: "declined", label: "Not chosen", status: "declined" },
];

export default async function AgentPage({ searchParams }: PageProps<"/seller/agent">) {
  const seller = await requireSeller();
  const { show } = await searchParams;
  const [shop, allBids] = await Promise.all([getShop(seller.shop.id), getShopBids(seller.shop.id)]);
  // The agent's own offers only: store-link orders had no agent in them. They
  // show on the Orders page once paid, when there is something to do.
  const bids = allBids.filter((b) => b.reasoning.source !== "store");

  const active = FILTERS.find((f) => f.key === show) ?? FILTERS[0];
  const shown = active.status ? bids.filter((b) => b.status === active.status) : bids;
  const count = (f: (typeof FILTERS)[number]) => (f.status ? bids.filter((b) => b.status === f.status).length : bids.length);
  const won = count(FILTERS[2]);

  return (
    <div className={styles.page}>
      <div className={styles.headText}>
        <SectionLabel icon="spark" tone="sky">
          Sales agent
        </SectionLabel>
        <h1 className={styles.title}>
          Your agent sells <em>while you&apos;re busy</em>
        </h1>
        <p className={styles.lede}>
          When a buyer nearby asks for something you stock, it makes an offer inside the limits you set. The AI writes the
          message; fixed rules set the price.
        </p>
      </div>

      <AgentControls agentEnabled={shop.agentEnabled} maxDiscountPct={shop.maxDiscountPct} />

      <section className={styles.panel} aria-labelledby="offers-title">
        <div className={styles.panelHead}>
          <h2 id="offers-title" className={styles.panelTitle}>
            Offers it made
          </h2>
          {bids.length > 0 && (
            <span className={styles.panelNote}>
              {bids.length} made, {won} accepted
            </span>
          )}
        </div>

        {bids.length > 0 && (
          <nav className={styles.filters} aria-label="Filter offers">
            {FILTERS.map((f) => (
              <Link
                key={f.key}
                className={`${styles.filter} ${active.key === f.key ? styles.filterOn : ""}`}
                href={f.key === "all" ? "/seller/agent" : `/seller/agent?show=${f.key}`}
                aria-current={active.key === f.key ? "page" : undefined}
              >
                {f.label} <small>{count(f)}</small>
              </Link>
            ))}
          </nav>
        )}

        {shown.length ? (
          <OfferList bids={shown} />
        ) : (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <Icon name="offers" />
            </span>
            <strong>{bids.length ? `No offers here yet.` : "No offers yet."}</strong>
            {bids.length
              ? "Try another filter to see the rest."
              : shop.agentEnabled
                ? "When a buyer nearby asks for something you stock, your agent answers with an offer and it shows here."
                : "Your agent is paused. Switch it on and it will start answering buyers."}
          </div>
        )}
      </section>
    </div>
  );
}
