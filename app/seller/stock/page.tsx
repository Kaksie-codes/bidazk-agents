import type { Metadata } from "next";
import Link from "next/link";
import { requireSeller } from "@/lib/auth/dal";
import { naira } from "@/lib/bidding/price";
import SectionLabel from "../../section-label";
import { getShopProducts } from "../data";
import { Icon } from "../icons";
import ui from "../../app-ui.module.css";
import styles from "../seller.module.css";

export const metadata: Metadata = { title: "Stock · Your shop · Bidazk" };

export default async function StockPage({ searchParams }: PageProps<"/seller/stock">) {
  const seller = await requireSeller();
  const { cat } = await searchParams;
  const products = await getShopProducts(seller.shop.id);

  const categories = [...new Set(products.map((p) => p.category))];
  const active = typeof cat === "string" && categories.includes(cat) ? cat : null;
  const shown = active ? products.filter((p) => p.category === active) : products;

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div className={styles.headText}>
          <SectionLabel icon="list">Your stock</SectionLabel>
          <h1 className={styles.title}>
            {products.length} items, <em>ready to sell</em>
          </h1>
          <p className={styles.lede}>
            Everything here can be offered by your agent. Open an item to change its price, floor, stock or photos.
          </p>
        </div>
        <Link className={`${ui.btnPrimary} ${ui.btnLarge}`} href="/seller/add">
          + Add an item
        </Link>
      </div>

      {categories.length > 1 && (
        <nav className={styles.filters} aria-label="Filter by category">
          <Link className={`${styles.filter} ${active ? "" : styles.filterOn}`} href="/seller/stock">
            All <small>{products.length}</small>
          </Link>
          {categories.map((c) => (
            <Link
              key={c}
              className={`${styles.filter} ${active === c ? styles.filterOn : ""}`}
              href={`/seller/stock?cat=${encodeURIComponent(c)}`}
            >
              {c} <small>{products.filter((p) => p.category === c).length}</small>
            </Link>
          ))}
        </nav>
      )}

      <ul className={styles.grid}>
        {shown.map((p) => {
          const stockCls = p.stock_qty === 0 ? styles.stockNone : p.stock_qty <= 2 ? styles.stockLow : "";
          return (
            <li key={p.id} className={styles.card}>
              <Link className={styles.cardLink} href={`/seller/stock/${p.id}`}>
                <span className={styles.media}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.images[0]} alt={p.name} loading="lazy" />
                  <span className={`${styles.pill} ${styles.pillLeft}`}>{p.condition === "new" ? "New" : "Fairly used"}</span>
                  {p.images.length > 1 && (
                    <span className={`${styles.pill} ${styles.pillRight}`}>
                      <Icon name="camera" /> {p.images.length}
                    </span>
                  )}
                </span>
                <span className={styles.cardBody}>
                  <span className={styles.cardName}>{p.name}</span>
                  <span className={styles.cardMeta}>{p.specs.map((s) => s.value).join(" · ") || p.description}</span>
                  <span className={styles.cardFoot}>
                    <span>
                      <span className={styles.priceLabel}>Price · floor {naira(p.floor_price_kobo)}</span>
                      <span className={styles.price}>{naira(p.price_kobo)}</span>
                    </span>
                    <span className={`${styles.stockBadge} ${stockCls}`}>
                      {p.stock_qty === 0 ? "Sold out" : `${p.stock_qty} in stock`}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
