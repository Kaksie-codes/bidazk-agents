import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBuyer } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { naira } from "@/lib/bidding/price";
import { AccountBar } from "../../../account-bar";
import SectionLabel from "../../../section-label";
import SiteFooter from "../../../site-footer";
import { AcceptButton, AskAgainButton } from "./offer-actions";
import ui from "../../../app-ui.module.css";
import styles from "./offers.module.css";
import { SpecList } from "../../../product-photo";
import { ProductGallery } from "../../../product-gallery";
import type { Spec } from "@/lib/catalog";

// AI calls (Gemini) can take 10-20 s when busy; allow up to 60 s on Vercel.
export const maxDuration = 60;

export const metadata: Metadata = { title: "Offers · Bidazk" };

type BidRow = {
  id: string;
  price_kobo: number;
  message: string;
  match_reason: string;
  status: "offered" | "accepted" | "declined";
  reasoning: { list_price_kobo: number; total_kobo: number; quantity: number; within_budget: boolean | null };
  shops: { name: string; market: string; area: string };
  products: { name: string; condition: "new" | "fairly_used"; images: string[]; specs: Spec[] };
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
    .select("id, price_kobo, message, match_reason, status, reasoning, shops(name, market, area), products(name, condition, images, specs)")
    .eq("request_id", id)
    .returns<BidRow[]>();

  // Ranking: within budget first, then lowest total price.
  const bids = (bidData ?? []).sort((a, b) => {
    const fit = (x: BidRow) => (x.reasoning.within_budget === false ? 1 : 0);
    return fit(a) - fit(b) || a.reasoning.total_kobo - b.reasoning.total_kobo;
  });
  const open = request.status === "open";
  const facts = [
    request.details,
    request.quantity > 1 ? `${request.quantity} needed` : null,
    request.budget_kobo ? `Budget ${naira(request.budget_kobo)}` : "No budget given",
    request.area,
  ].filter(Boolean);

  return (
    <>
      <AccountBar name={buyer.displayName} detail="Buyer" />
      <main className={ui.main}>
        <div className={`${ui.inner} ${ui.narrow} ${ui.head}`}>
          <Link href="/buyer" className={styles.back}>
            ← Ask for something else
          </Link>
          <div className={styles.headLabel}>
            <SectionLabel icon="buyers">Your request</SectionLabel>
          </div>
          <h1 className={ui.h1}>
            {request.quantity > 1 ? `${request.quantity} × ` : ""}
            <em>{request.item}</em>
          </h1>
          <ul className={styles.facts}>
            {facts.map((f) => (
              <li key={f} className={ui.chip}>
                {f}
              </li>
            ))}
          </ul>
          {request.raw_input && <p className={styles.heard}>“{request.raw_input}”</p>}
        </div>

        <section className={`${ui.inner} ${ui.narrow} ${ui.section}`}>
          <div className={ui.sectionHead}>
            <SectionLabel icon="shops" tone="sky">
              {bids.length === 0
                ? "No offers yet"
                : `${bids.length} ${bids.length === 1 ? "shop" : "shops"} answered`}
            </SectionLabel>
            {bids.length > 0 && <span className={ui.muted}>Best fit for your budget first</span>}
          </div>

          {bids.length === 0 && (
            <div className={`${ui.card} ${styles.empty}`}>
              <p>No shop that stocks this has answered yet.</p>
              {open && <AskAgainButton requestId={request.id} />}
            </div>
          )}

          <ol className={styles.offers}>
            {bids.map((bid, i) => {
              const r = bid.reasoning;
              const saved = r.list_price_kobo * r.quantity - r.total_kobo;
              return (
                <li key={bid.id} className={`${ui.card} ${styles.offer} ${styles[bid.status]}`}>
                  <div className={styles.offerHead}>
                    <div className={styles.shop}>
                      <span className={styles.avatar} aria-hidden="true">
                        {bid.shops.name.charAt(0)}
                      </span>
                      <div>
                        <h3 className={styles.shopName}>{bid.shops.name}</h3>
                        <p className={ui.muted}>
                          {bid.shops.market} · {bid.shops.area}
                        </p>
                      </div>
                    </div>
                    <div className={styles.price}>
                      <strong className={`${ui.money} ${styles.amount}`}>{naira(r.total_kobo)}</strong>
                      {saved > 0 && <span className={styles.was}>{naira(r.list_price_kobo * r.quantity)}</span>}
                      {r.quantity > 1 && <span className={ui.muted}>{naira(bid.price_kobo)} each</span>}
                    </div>
                  </div>

                  <div className={styles.chips}>
                    {i === 0 && open && <span className={`${ui.chip} ${ui.chipGreen}`}>Best offer</span>}
                    <span className={ui.chip}>{bid.products.condition === "new" ? "New" : "Fairly used"}</span>
                    {r.within_budget === true && <span className={`${ui.chip} ${ui.chipGreen}`}>Fits your budget</span>}
                    {r.within_budget === false && <span className={`${ui.chip} ${ui.chipDanger}`}>Above your budget</span>}
                    {saved > 0 && <span className={`${ui.chip} ${ui.chipAgent}`}>Agent took {naira(saved)} off</span>}
                  </div>

                  <div className={styles.item}>
                    <div className={styles.itemPhoto}>
                      <ProductGallery images={bid.products.images ?? []} alt={bid.products.name} size="md" />
                    </div>
                    <div className={styles.itemText}>
                      <p className={styles.product}>{bid.products.name}</p>
                      <SpecList specs={bid.products.specs ?? []} />
                    </div>
                  </div>

                  <div className={styles.agent}>
                    <span className={styles.agentLabel}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M12 2l2.2 6.3L20.5 10.5l-6.3 2.2L12 19l-2.2-6.3L3.5 10.5l6.3-2.2L12 2z"
                          fill="currentColor"
                        />
                      </svg>
                      {bid.shops.name.split(" ")[0]}&apos;s sales agent
                    </span>
                    <p>{bid.message}</p>
                  </div>

                  <p className={styles.reason}>
                    <strong>Why it matches:</strong> {bid.match_reason}
                  </p>

                  {bid.status === "offered" && open && <AcceptButton requestId={request.id} bidId={bid.id} />}
                  {bid.status === "accepted" && (
                    <p className={styles.acceptedNote}>You accepted this offer. Paying into escrow comes next.</p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
