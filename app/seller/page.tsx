import type { Metadata } from "next";
import Link from "next/link";
import { requireSeller } from "@/lib/auth/dal";
import { naira } from "@/lib/bidding/price";
import SectionLabel from "../section-label";
import { getShop, getShopBids, getShopProducts } from "./data";
import { Icon } from "./icons";
import { OfferList } from "./offer-list";
import { ShareLink } from "../store/share-link";
import styles from "./seller.module.css";

export const metadata: Metadata = { title: "Overview · Your shop · Bidazk" };

const LOW_STOCK = 2;

/** Morning / afternoon / evening in Calabar, whatever timezone the server runs in. */
function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function SellerOverview() {
  const seller = await requireSeller();
  const [bids, products, shop] = await Promise.all([
    getShopBids(seller.shop.id),
    getShopProducts(seller.shop.id),
    getShop(seller.shop.id),
  ]);

  // The offer and acceptance numbers describe the sales agent, so store-link
  // orders (no agent involved) are left out of them. They are sales all the same.
  const agentBids = bids.filter((b) => b.reasoning.source !== "store");
  const won = agentBids.filter((b) => b.status === "accepted");
  const waiting = agentBids.filter((b) => b.status === "offered").length;
  const sales = bids.filter((b) => b.status === "accepted").reduce((sum, b) => sum + b.reasoning.total_kobo, 0);
  const inStock = products.filter((p) => p.stock_qty > 0);
  const units = inStock.reduce((sum, p) => sum + p.stock_qty, 0);
  const low = products.filter((p) => p.stock_qty <= LOW_STOCK).sort((a, b) => a.stock_qty - b.stock_qty);

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div className={styles.headText}>
          <SectionLabel icon="shops">{seller.shop.market}</SectionLabel>
          <h1 className={styles.title}>
            {greeting()}, <em>{seller.displayName.split(" ")[0]}</em>
          </h1>
          <p className={styles.lede}>Here is what your sales agent has been doing while you serve customers.</p>
        </div>
        <span className={`${styles.status} ${shop.agentEnabled ? "" : styles.statusOff}`}>
          <span className={styles.dot} />
          {shop.agentEnabled ? "Agent answering buyers" : "Agent paused"}
        </span>
      </div>

      <section className={styles.stats} aria-label="Your numbers">
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Icon name="offers" />
          </span>
          <strong className={styles.statValue}>{agentBids.length}</strong>
          <span className={styles.statLabel}>Offers made</span>
          <span className={styles.statNote}>{waiting} waiting for the buyer</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Icon name="check" />
          </span>
          <strong className={styles.statValue}>{won.length}</strong>
          <span className={styles.statLabel}>Accepted</span>
          <span className={styles.statNote}>
            {agentBids.length ? `${Math.round((won.length / agentBids.length) * 100)}% of offers` : "No offers yet"}
          </span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Icon name="cash" />
          </span>
          <strong className={styles.statValue}>{naira(sales)}</strong>
          <span className={styles.statLabel}>In accepted sales</span>
          <span className={styles.statNote}>Paid into escrow on delivery</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Icon name="box" />
          </span>
          <strong className={styles.statValue}>{inStock.length}</strong>
          <span className={styles.statLabel}>Items in stock</span>
          <span className={styles.statNote}>{units} units on the shelf</span>
        </div>
      </section>

      {shop.slug && (
        <section className={`${styles.panel} ${styles.storeLink}`}>
          <div className={styles.panelHead}>
            <h2 className={styles.panelTitle}>Your store link</h2>
            <Link className={styles.link} href={`/store/${shop.slug}`} target="_blank">
              Open your store ↗
            </Link>
          </div>
          <p className={styles.panelNote}>
            Your {inStock.length} in-stock {inStock.length === 1 ? "item shows" : "items show"} here with photos and
            prices, and it updates as you sell. Put it in your WhatsApp status or Instagram bio. Customers order and pay
            into escrow.
          </p>
          <ShareLink path={`/store/${shop.slug}`} title={shop.name} showUrl />
        </section>
      )}

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <h2 className={styles.panelTitle}>How your agent sells</h2>
          <Link className={styles.link} href="/seller/agent">
            Settings →
          </Link>
        </div>
        <div className={`${styles.rules} ${styles.rulesWide}`}>
          <div className={styles.rule}>
            <strong>Never below your floor</strong>
            <span>It can&apos;t bid under the lowest price you set for an item.</span>
          </div>
          <div className={styles.rule}>
            <strong>
              At most <b>{shop.maxDiscountPct}%</b> off
            </strong>
            <span>Your max discount from the list price.</span>
          </div>
          <div className={styles.rule}>
            <strong>Only what you have</strong>
            <span>It offers items in stock, in the size or model asked for.</span>
          </div>
          <div className={styles.rule}>
            <strong>Always explained</strong>
            <span>Every offer shows how its price was set.</span>
          </div>
        </div>
      </section>

      <div className={styles.split}>
        <section className={styles.offerSection}>
          <div className={styles.panelHead}>
            <h2 className={styles.panelTitle}>Latest offers</h2>
            {agentBids.length > 0 && (
              <Link className={styles.link} href="/seller/agent">
                See all {agentBids.length} →
              </Link>
            )}
          </div>
          {agentBids.length ? (
            <OfferList bids={agentBids.slice(0, 3)} />
          ) : (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>
                <Icon name="offers" />
              </span>
              <strong>No offers yet.</strong>
              When a buyer nearby asks for something you stock, your agent answers with an offer and it shows here.
            </div>
          )}
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 className={styles.panelTitle}>Running low</h2>
            <Link className={styles.link} href="/seller/stock">
              All stock →
            </Link>
          </div>
          {low.length ? (
            <ul className={styles.mini}>
              {low.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link className={styles.miniItem} href={`/seller/stock/${p.id}`}>
                    <span className={styles.miniThumb}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.images[0]} alt="" loading="lazy" />
                    </span>
                    <span className={styles.miniText}>
                      <span className={styles.miniName}>{p.name}</span>
                      <span className={styles.miniMeta}>
                        {naira(p.price_kobo)} · {p.category}
                      </span>
                    </span>
                    <span className={`${styles.stockBadge} ${p.stock_qty === 0 ? styles.stockNone : styles.stockLow}`}>
                      {p.stock_qty === 0 ? "Sold out" : `${p.stock_qty} left`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.panelNote}>Everything has more than {LOW_STOCK} in stock.</p>
          )}
        </section>
      </div>
    </div>
  );
}
