import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireBuyer } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { naira } from "@/lib/bidding/price";
import { orderForBid } from "@/lib/escrow/orders";
import { ORDER_STEPS, orderStage } from "@/lib/escrow/stage";
import { possessive } from "@/lib/possessive";
import { isEscrowConfigured, stellarEnv } from "@/lib/stellar/config";
import { nairaBalanceKobo, walletAddress } from "@/lib/stellar/wallets";
import type { Spec } from "@/lib/catalog";
import { AccountBar } from "../../../../account-bar";
import SectionLabel from "../../../../section-label";
import SiteFooter from "../../../../site-footer";
import { ProductGallery } from "../../../../product-gallery";
import { SpecList } from "../../../../product-photo";
import { DealSteps, PayPanel } from "../../../../escrow/escrow-ui";
import { OrderTimeline } from "../../../../escrow/order-timeline";
import { Intro } from "../../../../motion";
import { AutoRefresh } from "./auto-refresh";
import ui from "../../../../app-ui.module.css";
import offers from "../offers.module.css";
import styles from "./order.module.css";

export const metadata: Metadata = { title: "Your order · Bidazk" };

type AcceptedBid = {
  id: string;
  price_kobo: number;
  reasoning: { list_price_kobo: number; total_kobo: number; quantity: number };
  shops: { name: string; slug: string; market: string; area: string };
  products: { name: string; condition: "new" | "fairly_used"; images: string[]; specs: Spec[] };
};

/**
 * The order: one accepted offer and its escrow deal. A request has at most one
 * accepted offer, so the order lives under its request and needs no id of its
 * own in the URL (the escrow row only exists once paying starts).
 */
export default async function OrderPage(props: PageProps<"/buyer/requests/[id]/order">) {
  const buyer = await requireBuyer();
  const { id } = await props.params;
  const db = createAdminClient();

  // Only the buyer who made the request can see its order.
  const { data: request } = await db
    .from("requests")
    .select("id, item, quantity, raw_input")
    .eq("id", id)
    .eq("buyer_id", buyer.id)
    .maybeSingle();
  if (!request) notFound();

  const { data: bid } = await db
    .from("bids")
    .select("id, price_kobo, reasoning, shops(name, slug, market, area), products(name, condition, images, specs)")
    .eq("request_id", id)
    .eq("status", "accepted")
    .maybeSingle<AcceptedBid>();
  // Nothing accepted yet: the offers are where to choose one.
  if (!bid) redirect(`/buyer/requests/${id}`);

  const escrowOn = isEscrowConfigured();
  const order = escrowOn ? await orderForBid(bid.id) : null;
  const stage = orderStage(order?.status ?? null);

  // Wallet balance only matters before paying. Looking never creates a wallet:
  // that happens on the first top-up.
  let balanceKobo = 0;
  if (escrowOn && (!order || order.status === "paying")) {
    const address = await walletAddress({ accountId: buyer.id });
    balanceKobo = address ? await nairaBalanceKobo(address).catch(() => 0) : 0;
  }

  const r = bid.reasoning;
  const listTotal = r.list_price_kobo * r.quantity;
  const saved = listTotal - r.total_kobo;

  // How the last step reads depends on how the deal ended.
  const steps: string[] = [...ORDER_STEPS];
  if (order?.status === "refunded" || order?.status === "cancelled") steps[steps.length - 1] = "Money back to you";
  if (order?.status === "resolved") steps[steps.length - 1] = "Settled by the referee";

  return (
    <>
      <AccountBar name={buyer.displayName} detail="Buyer" />
      {/* Keeps the page current while the shop acts on the other side. */}
      {escrowOn && !stage.done && <AutoRefresh everyMs={5000} />}
      <main className={ui.main}>
        <div className={`${ui.inner} ${offers.layout}`}>
          {/* Left: what was bought, from whom, for how much. */}
          <aside className={offers.side}>
            <div className={offers.sideInner}>
              <Intro>
                <Link href={`/buyer/requests/${id}`} className={offers.back}>
                  <span aria-hidden="true">←</span> All offers
                </Link>
              </Intro>

              <Intro delay={0.05} className={offers.titleRow}>
                <SectionLabel icon="buyers">Your order</SectionLabel>
                <span
                  className={`${offers.status} ${stage.done ? styles.statusDone : stage.warn ? styles.statusWarn : offers.statusLive}`}
                >
                  {!stage.done && !stage.warn && <span className={offers.statusDot} aria-hidden="true" />}
                  {stage.label}
                </span>
              </Intro>

              <Intro delay={0.1}>
                <h1 className={`${ui.h1} ${offers.title}`}>
                  {request.quantity > 1 ? `${request.quantity} × ` : ""}
                  <em>{request.item}</em>
                </h1>
              </Intro>

              <Intro delay={0.18}>
                <div className={`${ui.card} ${styles.summary}`}>
                  {/* Phones get a thumbnail instead, so paying is not pushed below the fold. */}
                  <div className={styles.gallery}>
                    <ProductGallery images={bid.products.images ?? []} alt={bid.products.name} size="md" />
                  </div>

                  <div className={styles.sellerRow}>
                    {bid.products.images?.[0] && (
                      /* eslint-disable-next-line @next/next/no-img-element -- pre-sized product photo */
                      <img className={styles.thumb} src={bid.products.images[0]} alt="" />
                    )}
                    <div className={styles.seller}>
                      <span className={styles.shopName}>{bid.shops.name}</span>
                      <span className={ui.muted}>
                        {bid.shops.market} · {bid.shops.area}
                      </span>
                      <Link href={`/store/${bid.shops.slug}`} className={styles.storeLink}>
                        See the whole store <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>

                  <div>
                    <p className={styles.product}>{bid.products.name}</p>
                    <span className={ui.chip}>{bid.products.condition === "new" ? "New" : "Fairly used"}</span>
                  </div>

                  <dl className={styles.bill}>
                    <div>
                      <dt>
                        Shop price{r.quantity > 1 ? ` × ${r.quantity}` : ""}
                      </dt>
                      <dd className={ui.money}>{naira(listTotal)}</dd>
                    </div>
                    {saved > 0 && (
                      <div className={styles.discount}>
                        <dt>Sales agent discount</dt>
                        <dd className={ui.money}>−{naira(saved)}</dd>
                      </div>
                    )}
                    <div className={styles.total}>
                      <dt>You pay</dt>
                      <dd className={ui.money}>{naira(r.total_kobo)}</dd>
                    </div>
                  </dl>

                  {(bid.products.specs ?? []).length > 0 && (
                    <details className={styles.specs}>
                      <summary>Item details</summary>
                      <SpecList specs={bid.products.specs} />
                    </details>
                  )}
                </div>
              </Intro>
            </div>
          </aside>

          {/* Right: where the deal is, and the one thing to do next. */}
          <section className={offers.main} aria-label="Order progress">
            <Intro delay={0.12}>
              <ol className={styles.steps}>
                {steps.map((label, i) => {
                  const state = i < stage.step ? "done" : i === stage.step ? (stage.warn ? "warn" : "now") : "next";
                  return (
                    <li key={label} className={styles[state]} aria-current={state === "now" ? "step" : undefined}>
                      <span className={styles.stepMark} aria-hidden="true">
                        {state === "done" ? (
                          <svg viewBox="0 0 24 24">
                            <path d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6 11-11-1.4-1.4z" fill="currentColor" />
                          </svg>
                        ) : (
                          i + 1
                        )}
                      </span>
                      <span className={styles.stepLabel}>{label}</span>
                    </li>
                  );
                })}
              </ol>
            </Intro>

            <Intro delay={0.2} className={styles.current}>
              {!escrowOn && (
                <div className={`${ui.card} ${styles.note}`}>
                  <h2 className={styles.noteTitle}>You accepted {possessive(bid.shops.name)} offer</h2>
                  <p className={ui.muted}>Paying into escrow isn&apos;t switched on in this deployment yet.</p>
                </div>
              )}

              {escrowOn && (!order || order.status === "paying") && (
                <PayPanel
                  bidId={bid.id}
                  amountKobo={r.total_kobo}
                  balanceKobo={balanceKobo}
                  shopName={bid.shops.name}
                  confirming={Boolean(order?.pay_tx)}
                />
              )}

              {escrowOn && order && order.status !== "paying" && (
                <>
                  <DealSteps
                    orderId={order.id}
                    side="buyer"
                    status={order.status}
                    amountKobo={order.amount_kobo}
                    buyerRefundKobo={order.buyer_refund_kobo}
                    deliveryDeadline={order.delivery_deadline}
                    inspectionEnds={order.inspection_ends}
                    other={bid.shops.name}
                  />
                  <OrderTimeline events={order.events} contractId={stellarEnv().escrowContractId} />
                </>
              )}
            </Intro>

            <p className={styles.asked}>
              You asked: <q>{request.raw_input}</q>
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
