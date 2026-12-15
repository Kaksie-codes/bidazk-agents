import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSeller } from "@/lib/auth/dal";
import { lowestAllowedKobo, naira } from "@/lib/bidding/price";
import { ProductGallery } from "../../../product-gallery";
import { getShop, getShopBids, getShopProduct } from "../../data";
import { PhotoManager, PriceStockForm } from "../../seller-forms";
import styles from "../../seller.module.css";

// Adding photos uploads to storage; allow time on a slow connection.
export const maxDuration = 60;

export const metadata: Metadata = { title: "Item · Your shop · Bidazk" };

export default async function ItemPage({ params }: PageProps<"/seller/stock/[id]">) {
  const seller = await requireSeller();
  const { id } = await params;
  const [product, shop, bids] = await Promise.all([
    getShopProduct(seller.shop.id, id),
    getShop(seller.shop.id),
    getShopBids(seller.shop.id),
  ]);
  if (!product) notFound(); // not yours, or doesn't exist: same answer

  const lowest = lowestAllowedKobo(product.price_kobo, product.floor_price_kobo, shop.maxDiscountPct);
  const offers = bids.filter((b) => b.products.id === product.id);

  return (
    <div className={styles.page}>
      <Link className={styles.back} href="/seller/stock">
        ← All stock
      </Link>

      <div className={styles.detail}>
        <div className={styles.stack}>
          <ProductGallery images={product.images} alt={product.name} />
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>Photos</h2>
              <span className={styles.panelNote}>{product.images.length} of 6</span>
            </div>
            <p className={styles.panelNote}>The first photo is the cover buyers see first. Clear photos from a few angles win more offers.</p>
            <PhotoManager productId={product.id} images={product.images} />
          </section>
        </div>

        <div className={styles.detailInfo}>
          <div className={styles.chips}>
            <span className={styles.chip}>{product.category}</span>
            <span className={`${styles.chip} ${styles.chipGreen}`}>{product.condition === "new" ? "New" : "Fairly used"}</span>
          </div>
          <h1 className={styles.title}>{product.name}</h1>
          <p className={styles.lede}>{product.description}</p>

          {product.specs.length > 0 && (
            <dl className={styles.specs}>
              {product.specs.map((s) => (
                <div key={s.label} className={styles.spec}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Price and stock</h2>
            <PriceStockForm
              productId={product.id}
              price={product.price_kobo / 100}
              floor={product.floor_price_kobo / 100}
              stock={product.stock_qty}
            />
            <p className={styles.agentNote}>
              <strong>Your agent</strong> offers this between <b>{naira(product.price_kobo)}</b> and <b>{naira(lowest)}</b>:
              your floor, or {shop.maxDiscountPct}% off, whichever is higher.
              {offers.length > 0 && ` It has offered it ${offers.length} time${offers.length === 1 ? "" : "s"} so far.`}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
