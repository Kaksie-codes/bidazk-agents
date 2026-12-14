import type { Metadata } from "next";
import { requireSeller } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { naira } from "@/lib/bidding/price";
import { CATEGORIES } from "@/lib/demo/seed-data";
import { AccountBar } from "../account-bar";
import { AddProductForm, AgentSettingsForm, ProductRow } from "./seller-forms";
import styles from "./seller.module.css";

export const metadata: Metadata = { title: "Shop · Bidazk Agents" };

type Bid = {
  id: string;
  price_kobo: number;
  status: "offered" | "accepted" | "declined";
  message: string;
  match_reason: string;
  created_at: string;
  reasoning: { total_kobo: number; quantity: number; within_budget: boolean | null; steps: { rule: string; detail: string }[] };
  products: { name: string };
  requests: { item: string; details: string | null; budget_kobo: number | null; area: string | null };
};

export default async function SellerPage() {
  const seller = await requireSeller();
  const db = createAdminClient();

  const [{ data: shop }, { data: products }, { data: bids }] = await Promise.all([
    db.from("shops").select("agent_enabled, max_discount_pct").eq("id", seller.shop.id).single(),
    db
      .from("products")
      .select("id, name, category, condition, price_kobo, floor_price_kobo, stock_qty")
      .eq("shop_id", seller.shop.id)
      .order("category")
      .order("name"),
    db
      .from("bids")
      .select("id, price_kobo, status, message, match_reason, created_at, reasoning, products(name), requests(item, details, budget_kobo, area)")
      .eq("shop_id", seller.shop.id)
      .order("created_at", { ascending: false })
      .limit(20)
      .returns<Bid[]>(),
  ]);

  const won = (bids ?? []).filter((b) => b.status === "accepted");

  return (
    <>
      <AccountBar name={seller.shop.name} detail={`${seller.displayName} · ${seller.shop.market}`} />
      <main className={styles.page}>
        <h1>{seller.shop.name}</h1>

        <section className={styles.stats}>
          <div>
            <strong>{bids?.length ?? 0}</strong>
            <span>offers made by your agent</span>
          </div>
          <div>
            <strong>{won.length}</strong>
            <span>accepted by buyers</span>
          </div>
          <div>
            <strong>{naira(won.reduce((sum, b) => sum + b.reasoning.total_kobo, 0))}</strong>
            <span>in accepted sales</span>
          </div>
        </section>

        <section className={styles.card}>
          <h2>Your sales agent</h2>
          <p className={styles.muted}>
            It answers buyers whose request matches your stock, with a price between your list price and your floor. It
            never goes below your floor.
          </p>
          <AgentSettingsForm agentEnabled={shop?.agent_enabled ?? false} maxDiscountPct={Number(shop?.max_discount_pct ?? 0)} />
        </section>

        <section className={styles.card}>
          <h2>Offers your agent made</h2>
          {!bids?.length && <p className={styles.muted}>None yet. When a buyer asks for something you stock, it shows here.</p>}
          <ul className={styles.bids}>
            {bids?.map((b) => (
              <li key={b.id} className={styles.bid}>
                <div className={styles.bidHead}>
                  <div>
                    <strong>
                      {b.reasoning.quantity > 1 ? `${b.reasoning.quantity} × ` : ""}
                      {b.requests.item}
                    </strong>
                    <p className={styles.muted}>
                      {[
                        b.requests.details,
                        b.requests.budget_kobo ? `budget ${naira(b.requests.budget_kobo)}` : "no budget",
                        b.requests.area,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className={styles.bidPrice}>
                    <strong>{naira(b.reasoning.total_kobo)}</strong>
                    <span className={`${styles.status} ${styles[b.status]}`}>
                      {b.status === "offered" ? "Waiting" : b.status === "accepted" ? "Accepted" : "Not chosen"}
                    </span>
                  </div>
                </div>
                <p className={styles.muted}>Offered: {b.products.name}</p>
                <details className={styles.why}>
                  <summary>How your agent priced it</summary>
                  <ol>
                    {b.reasoning.steps.map((s, i) => (
                      <li key={i}>
                        <strong>{s.rule}:</strong> {s.detail}
                      </li>
                    ))}
                  </ol>
                  <p className={styles.muted}>Message sent: “{b.message}”</p>
                </details>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.card}>
          <h2>Your stock</h2>
          <p className={styles.muted}>
            The floor is the lowest price you accept. Buyers never see it. Items with 0 in stock are not offered.
          </p>
          <div className={styles.table}>
            <div className={`${styles.row} ${styles.headRow}`}>
              <span>Item</span>
              <span>Price (₦)</span>
              <span>Floor (₦)</span>
              <span>Stock</span>
              <span />
            </div>
            {products?.map((p) => (
              <ProductRow
                key={p.id}
                product={{
                  id: p.id,
                  name: p.name,
                  label: `${p.category} · ${p.condition === "new" ? "New" : "Fairly used"}`,
                  price: p.price_kobo / 100,
                  floor: p.floor_price_kobo / 100,
                  stock: p.stock_qty,
                }}
              />
            ))}
          </div>
          <h3 className={styles.addTitle}>Add an item</h3>
          <AddProductForm categories={[...CATEGORIES]} />
        </section>
      </main>
    </>
  );
}
