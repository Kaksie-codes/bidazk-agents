import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getCurrentAccount } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { AccountBar } from "../../account-bar";
import SiteHeader from "../../site-header";
import SiteFooter from "../../site-footer";
import { Intro } from "../../motion";
import { ShareLink } from "../share-link";
import { StoreShelf, type StoreItem } from "../store-shelf";
import ui from "../../app-ui.module.css";
import styles from "../store.module.css";

// A shop's own page, built from its stock: what the "free store link" on the
// landing page promises. Public: anyone with the link can browse, and ordering
// makes a guest buyer account the same way asking for something does.

type Shop = { id: string; slug: string; name: string; market: string; area: string; description: string };

// Called by generateMetadata and the page in the same request: fetch once.
const getStore = cache(async (slug: string) => {
  const db = createAdminClient();
  const { data: shop } = await db
    .from("shops")
    .select("id, slug, name, market, area, description")
    .eq("slug", slug)
    .maybeSingle<Shop>();
  if (!shop) return null;

  // Only what a buyer may see. Never the floor price (the lowest the shop
  // accepts) or anything the shop's agent uses to negotiate.
  const { data: products } = await db
    .from("products")
    .select("id, name, description, category, condition, price_kobo, stock_qty, images, specs")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false })
    .returns<StoreItem[]>();
  return { shop, products: products ?? [] };
});

export async function generateMetadata(props: PageProps<"/store/[slug]">): Promise<Metadata> {
  const store = await getStore((await props.params).slug);
  if (!store) return { title: "Store not found · Bidazk" };
  return {
    title: `${store.shop.name} · ${store.shop.market}`,
    description: store.shop.description,
    // Shared in WhatsApp and Instagram: the link preview is the shop's first impression.
    openGraph: {
      title: store.shop.name,
      description: `${store.shop.description} ${store.shop.market}, ${store.shop.area}.`,
      images: store.products[0]?.images[0] ? [store.products[0].images[0]] : undefined,
    },
  };
}

export default async function StorePage(props: PageProps<"/store/[slug]">) {
  const { slug } = await props.params;
  const [store, account] = await Promise.all([getStore(slug), getCurrentAccount()]);
  if (!store) notFound();
  const { shop, products } = store;

  // In stock first; sold-out items stay visible (customers ask about them) but last.
  const items = [...products].sort((a, b) => Number(b.stock_qty > 0) - Number(a.stock_qty > 0));
  const inStock = items.filter((p) => p.stock_qty > 0).length;
  const initials = shop.name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <>
      {account ? (
        <AccountBar name={account.displayName} detail={account.role === "seller" ? "Shop" : account.role === "referee" ? "Referee" : "Buyer"} />
      ) : (
        <SiteHeader />
      )}
      <main className={ui.main}>
        <div className={ui.inner}>
          <Intro className={styles.hero}>
            <span className={styles.logo} aria-hidden="true">
              {initials}
            </span>
            <div className={styles.heroText}>
              <p className={styles.where}>
                {shop.market} · {shop.area}, Calabar
              </p>
              <h1 className={`${ui.h1} ${styles.name}`}>
                <em>{shop.name}</em>
              </h1>
              <p className={styles.about}>{shop.description}</p>
              <ul className={styles.facts}>
                <li>
                  <b>{inStock}</b> {inStock === 1 ? "item" : "items"} in stock
                </li>
                <li className={styles.factSafe}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3zm-1.2 14.2-3.5-3.5 1.4-1.4 2.1 2.1 4.9-4.9 1.4 1.4-6.3 6.3z"
                    />
                  </svg>
                  Pay into escrow: the shop is paid when you confirm you got it
                </li>
              </ul>
            </div>
            <div className={styles.heroActions}>
              <ShareLink path={`/store/${shop.slug}`} title={shop.name} />
            </div>
          </Intro>

          {items.length ? (
            <StoreShelf items={items} shopName={shop.name} />
          ) : (
            <div className={`${ui.card} ${styles.empty}`}>
              <h2 className={styles.emptyTitle}>Nothing listed yet</h2>
              <p className={ui.muted}>{shop.name} hasn&apos;t added any stock. Check back soon.</p>
            </div>
          )}

          <section className={styles.how} aria-labelledby="how-title">
            <h2 id="how-title" className={styles.howTitle}>
              Buying here is safe
            </h2>
            <ol className={styles.howSteps}>
              <li>
                <b>Order</b>
                <span>Pick an item and order it at the price you see.</span>
              </li>
              <li>
                <b>Pay into escrow</b>
                <span>Your money waits in a Stellar smart contract, not with the shop.</span>
              </li>
              <li>
                <b>Confirm and release</b>
                <span>The shop is paid when you confirm you got it. If they don&apos;t deliver, you get it back.</span>
              </li>
            </ol>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
