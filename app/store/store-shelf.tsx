"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Spec } from "@/lib/catalog";
import { naira } from "@/lib/bidding/price";
import { orderHref } from "@/lib/escrow/stage";
import { ProductGallery } from "../product-gallery";
import { SpecList } from "../product-photo";
import { orderFromStore } from "./actions";
import ui from "../app-ui.module.css";
import styles from "./store.module.css";

/** One listed item: only what a buyer may see (no floor price). */
export type StoreItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  condition: "new" | "fairly_used";
  price_kobo: number;
  stock_qty: number;
  images: string[];
  specs: Spec[];
};

const LOW = 2;

/** The shop's stock as a grid; tapping an item opens it in full, with Order. */
export function StoreShelf({ items, shopName }: { items: StoreItem[]; shopName: string }) {
  const categories = [...new Set(items.map((i) => i.category))];
  const [category, setCategory] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = category ? items.filter((i) => i.category === category) : items;
  const open = items.find((i) => i.id === openId) ?? null;

  return (
    <section aria-label={`${shopName} stock`}>
      {categories.length > 1 && (
        <div className={styles.filters} role="group" aria-label="Filter by category">
          {[null, ...categories].map((c) => (
            <button
              key={c ?? "all"}
              type="button"
              className={`${styles.filter} ${category === c ? styles.filterOn : ""}`}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c ?? "All"}
              <span className={styles.filterCount}>
                {c ? items.filter((i) => i.category === c).length : items.length}
              </span>
            </button>
          ))}
        </div>
      )}

      <ul className={styles.grid}>
        {shown.map((item) => {
          const soldOut = item.stock_qty < 1;
          return (
            <li key={item.id} className={`${styles.item} ${soldOut ? styles.soldOut : ""}`}>
              <button type="button" className={styles.itemHit} onClick={() => setOpenId(item.id)}>
                <span className={styles.photo}>
                  {item.images[0] && (
                    /* eslint-disable-next-line @next/next/no-img-element -- pre-sized product photo */
                    <img src={item.images[0]} alt="" loading="lazy" />
                  )}
                  {soldOut ? (
                    <span className={`${styles.badge} ${styles.badgeOut}`}>Sold out</span>
                  ) : item.stock_qty <= LOW ? (
                    <span className={styles.badge}>Only {item.stock_qty} left</span>
                  ) : null}
                </span>
                <span className={styles.itemBody}>
                  <span className={styles.itemName}>{item.name}</span>
                  <span className={styles.itemMeta}>
                    {item.condition === "new" ? "New" : "Fairly used"} · {item.category}
                  </span>
                  <span className={styles.itemRow}>
                    <strong className={`${ui.money} ${styles.itemPrice}`}>{naira(item.price_kobo)}</strong>
                    <span className={styles.itemCta} aria-hidden="true">
                      {soldOut ? "View" : "Order"}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <ItemPanel item={open} shopName={shopName} onClose={() => setOpenId(null)} />
    </section>
  );
}

/** One item in full: a panel from the right on desktop, a sheet on phones. */
function ItemPanel({ item, shopName, onClose }: { item: StoreItem | null; shopName: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Keep the last item while the panel slides out.
  const [shown, setShown] = useState<StoreItem | null>(item);
  if (item && item !== shown) setShown(item);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (item && !dialog.open) {
      dialog.showModal();
      dialog.focus();
    }
    if (!item && dialog.open) dialog.close();
  }, [item]);

  function close() {
    if (pending) return;
    setError(null);
    onClose();
  }

  function order(id: string) {
    setError(null);
    start(async () => {
      const r = await orderFromStore(id);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      router.push(orderHref(r.requestId));
    });
  }

  const soldOut = (shown?.stock_qty ?? 0) < 1;

  return (
    <dialog
      ref={ref}
      className={styles.panel}
      aria-label={shown?.name ?? "Item"}
      tabIndex={-1}
      onCancel={(e) => pending && e.preventDefault()}
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      {shown && (
        <div className={styles.panelInner}>
          <div className={styles.panelBar}>
            <span className={styles.grabber} aria-hidden="true" />
            <button type="button" className={styles.close} onClick={close} aria-label="Close" disabled={pending}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>

          <div className={styles.panelBody}>
            <ProductGallery key={shown.id} images={shown.images} alt={shown.name} size="lg" />
            <div className={styles.panelHead}>
              <h2 className={styles.panelName}>{shown.name}</h2>
              <strong className={`${ui.money} ${styles.panelPrice}`}>{naira(shown.price_kobo)}</strong>
            </div>
            <div className={styles.panelChips}>
              <span className={ui.chip}>{shown.condition === "new" ? "New" : "Fairly used"}</span>
              <span className={ui.chip}>{shown.category}</span>
              {soldOut ? (
                <span className={`${ui.chip} ${ui.chipDanger}`}>Sold out</span>
              ) : (
                <span className={`${ui.chip} ${ui.chipGreen}`}>
                  {shown.stock_qty <= LOW ? `Only ${shown.stock_qty} left` : "In stock"}
                </span>
              )}
            </div>
            <p className={styles.panelText}>{shown.description}</p>
            {shown.specs.length > 0 && (
              <div className={styles.panelSection}>
                <h3 className={styles.panelLabel}>Details</h3>
                <SpecList specs={shown.specs} />
              </div>
            )}
          </div>

          <div className={styles.panelActions}>
            {error && (
              <p className={ui.errorText} role="alert">
                {error}
              </p>
            )}
            <div className={styles.panelBuy}>
              <span className={styles.panelTotal}>
                <span className={ui.muted}>{soldOut ? "Sold out" : "You pay into escrow"}</span>
                <strong className={ui.money}>{naira(shown.price_kobo)}</strong>
              </span>
              <button
                type="button"
                className={`${ui.btnPrimary} ${ui.btnLarge}`}
                disabled={soldOut || pending}
                onClick={() => order(shown.id)}
              >
                {pending ? "Placing order…" : soldOut ? "Sold out" : "Order now"}
              </button>
            </div>
            <p className={styles.panelFine}>
              {shopName} is paid only when you confirm you got it. If they don&apos;t deliver, you get your money back.
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
