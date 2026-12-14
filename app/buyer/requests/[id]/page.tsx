import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBuyer } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { naira } from "@/lib/bidding/price";
import { AccountBar } from "../../../account-bar";
import { AcceptButton, AskAgainButton } from "./offer-actions";
import styles from "./offers.module.css";

export const metadata: Metadata = { title: "Offers · Bidazk Agents" };

type BidRow = {
  id: string;
  price_kobo: number;
  message: string;
  match_reason: string;
  status: "offered" | "accepted" | "declined";
  reasoning: { list_price_kobo: number; total_kobo: number; quantity: number; within_budget: boolean | null };
  shops: { name: string; market: string; area: string };
  products: { name: string; condition: "new" | "fairly_used" };
};

export default async function RequestPage(props: PageProps<"/buyer/requests/[id]">) {
  const buyer = await requireBuyer();
  const { id } = await props.params;
  const db = createAdminClient();

  // Only the buyer who made the request can see it.
  const { data: request } = await db
    .from("requests")
    .select("id, item, details, quantity, budget_kobo, area, raw_input, status, created_at")
    .eq("id", id)
    .eq("buyer_id", buyer.id)
    .maybeSingle();
  if (!request) notFound();

  const { data: bidData } = await db
    .from("bids")
    .select("id, price_kobo, message, match_reason, status, reasoning, shops(name, market, area), products(name, condition)")
    .eq("request_id", id)
    .returns<BidRow[]>();

  // Ranking: within budget first, then lowest total price.
  const bids = (bidData ?? []).sort((a, b) => {
    const fit = (x: BidRow) => (x.reasoning.within_budget === false ? 1 : 0);
    return fit(a) - fit(b) || a.reasoning.total_kobo - b.reasoning.total_kobo;
  });
  const open = request.status === "open";

  return (
    <>
      <AccountBar name={buyer.displayName} detail="Buyer" />
      <main className={styles.page}>
        <Link href="/buyer" className={styles.back}>
          ← New request
        </Link>

        <section className={styles.request}>
          <h1>
            {request.quantity > 1 ? `${request.quantity} × ` : ""}
            {request.item}
          </h1>
          <p className={styles.meta}>
            {[request.details, request.budget_kobo ? `Budget ${naira(request.budget_kobo)}` : "No budget given", request.area]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {request.raw_input && <p className={styles.heard}>“{request.raw_input}”</p>}
        </section>

        <h2 className={styles.count}>
          {bids.length === 0
            ? "No offers yet"
            : `${bids.length} ${bids.length === 1 ? "shop" : "shops"} answered`}
        </h2>

        {bids.length === 0 && (
          <div className={styles.empty}>
            <p>No shop that stocks this has answered yet.</p>
            {open && <AskAgainButton requestId={request.id} />}
          </div>
        )}

        <ol className={styles.offers}>
          {bids.map((bid, i) => {
            const r = bid.reasoning;
            const saved = r.list_price_kobo * r.quantity - r.total_kobo;
            return (
              <li key={bid.id} className={`${styles.offer} ${styles[bid.status]}`}>
                <div className={styles.offerHead}>
                  <div>
                    {i === 0 && open && <span className={styles.best}>Best offer</span>}
                    <h3>{bid.shops.name}</h3>
                    <p className={styles.meta}>
                      {bid.shops.market} · {bid.shops.area}
                    </p>
                  </div>
                  <div className={styles.price}>
                    <strong>{naira(r.total_kobo)}</strong>
                    {r.quantity > 1 && <span className={styles.meta}>{naira(bid.price_kobo)} each</span>}
                    {saved > 0 && <span className={styles.was}>{naira(r.list_price_kobo * r.quantity)}</span>}
                  </div>
                </div>

                <p className={styles.product}>
                  {bid.products.name}
                  <span className={styles.tag}>{bid.products.condition === "new" ? "New" : "Fairly used"}</span>
                  {r.within_budget === true && <span className={styles.fits}>Fits your budget</span>}
                  {r.within_budget === false && <span className={styles.over}>Above your budget</span>}
                </p>

                <p className={styles.agent}>
                  <span className={styles.agentLabel}>Sales agent</span> {bid.message}
                </p>
                <p className={styles.reason}>Why it matches: {bid.match_reason}</p>
                {saved > 0 && <p className={styles.reason}>The agent took {naira(saved)} off the shop price.</p>}

                {bid.status === "offered" && open && <AcceptButton requestId={request.id} bidId={bid.id} />}
                {bid.status === "accepted" && (
                  <p className={styles.accepted}>You accepted this offer. Paying into escrow comes next.</p>
                )}
              </li>
            );
          })}
        </ol>
      </main>
    </>
  );
}
