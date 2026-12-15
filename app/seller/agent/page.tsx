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

const PAGE_SIZE = 6;

/** Page numbers to show: all of them when few, else the ends and the current
 *  page's neighbours, with null where numbers are skipped. */
function pageList(current: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, pages, current - 1, current, current + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...keep].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? [null, n] : [n]));
}

export default async function AgentPage({ searchParams }: PageProps<"/seller/agent">) {
  const seller = await requireSeller();
  const { show, page: pageParam } = await searchParams;
  const [shop, allBids] = await Promise.all([getShop(seller.shop.id), getShopBids(seller.shop.id)]);
  // The agent's own offers only: store-link orders had no agent in them. They
  // show on the Orders page once paid, when there is something to do.
  const bids = allBids.filter((b) => b.reasoning.source !== "store");

  const active = FILTERS.find((f) => f.key === show) ?? FILTERS[0];
  const shown = active.status ? bids.filter((b) => b.status === active.status) : bids;
  const count = (f: (typeof FILTERS)[number]) => (f.status ? bids.filter((b) => b.status === f.status).length : bids.length);
  const won = count(FILTERS[2]);

  // Newest first, six a page. The filter and the page live in the URL, so
  // Back and shared links land on the same view.
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number(Array.isArray(pageParam) ? pageParam[0] : pageParam) || 1));
  const onPage = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hrefFor = (n: number) => {
    const q = new URLSearchParams();
    if (active.key !== "all") q.set("show", active.key);
    if (n > 1) q.set("page", String(n));
    const qs = q.toString();
    return `/seller/agent${qs ? `?${qs}` : ""}#offers-title`;
  };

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

      <section className={styles.offerSection} aria-labelledby="offers-title">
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
          <>
            <OfferList bids={onPage} />
            {pages > 1 && (
              <nav className={styles.pager} aria-label="Offer pages">
                <span className={styles.pagerInfo}>
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, shown.length)} of {shown.length}
                </span>
                <span className={styles.pagerLinks}>
                  {page > 1 ? (
                    <Link className={styles.pageLink} href={hrefFor(page - 1)} aria-label="Previous page">
                      ←
                    </Link>
                  ) : (
                    <span className={`${styles.pageLink} ${styles.pageOff}`} aria-hidden="true">
                      ←
                    </span>
                  )}
                  {pageList(page, pages).map((n, i) =>
                    n === null ? (
                      <span key={`gap-${i}`} className={styles.pageGap} aria-hidden="true">
                        …
                      </span>
                    ) : (
                      <Link
                        key={n}
                        className={`${styles.pageLink} ${n === page ? styles.pageOn : ""}`}
                        href={hrefFor(n)}
                        aria-current={n === page ? "page" : undefined}
                        aria-label={`Page ${n}`}
                      >
                        {n}
                      </Link>
                    ),
                  )}
                  {page < pages ? (
                    <Link className={styles.pageLink} href={hrefFor(page + 1)} aria-label="Next page">
                      →
                    </Link>
                  ) : (
                    <span className={`${styles.pageLink} ${styles.pageOff}`} aria-hidden="true">
                      →
                    </span>
                  )}
                </span>
              </nav>
            )}
          </>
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
