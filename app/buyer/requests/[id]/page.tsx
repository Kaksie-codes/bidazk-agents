import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBuyer } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { naira } from "@/lib/bidding/price";
import { AccountBar } from "../../../account-bar";
import SectionLabel from "../../../section-label";
import SiteFooter from "../../../site-footer";
import { AcceptButton, AskAgainButton, CounterButton, RaiseBudgetButton, type AcceptOffer } from "./offer-actions";
import { RequestTicket } from "./request-ticket";
import { LiveOffers, UnlessStale, WhileAsking } from "./live-offers";
import { OfferPreview } from "./offer-preview";
import { ASKING_MAX_MS, HARD_LIMIT_MS, type LivePhase } from "./live-timing";
// Show how fast a shop answered only when that is about this request being sent.
const QUICK_ANSWER_S = 120;
import ui from "../../../app-ui.module.css";
import styles from "./offers.module.css";
import { SpecList } from "../../../product-photo";
import { ProductGallery } from "../../../product-gallery";
import type { Spec } from "@/lib/catalog";
import { orderForBid } from "@/lib/escrow/orders";
import { orderHref, orderStage, type Stage } from "@/lib/escrow/stage";
import { possessive } from "@/lib/possessive";
import { isEscrowConfigured } from "@/lib/stellar/config";
import { Intro, StaggerList, StaggerListItem } from "../../../motion";

// AI calls (Gemini) can take 10-20 s when busy; allow up to 60 s on Vercel.
export const maxDuration = 60;

export const metadata: Metadata = { title: "Offers · Bidazk" };

// Shop avatars cycle through the fixed panel tints, so a list of offers has
// the same rhythm as the landing page's panels.
const AVATAR_TINTS = ["green", "sky", "blush", "sand"] as const;

const SPARKLE = "M12 2l2.2 6.3L20.5 10.5l-6.3 2.2L12 19l-2.2-6.3L3.5 10.5l6.3-2.2L12 2z";

type BidRow = {
  id: string;
  price_kobo: number;
  message: string;
  match_reason: string;
  status: "offered" | "accepted" | "declined";
  created_at: string;
  reasoning: {
    list_price_kobo: number;
    total_kobo: number;
    quantity: number;
    within_budget: boolean | null;
    /** Set once the buyer countered: what they asked and how the agent answered. */
    counter?: { asked_kobo: number; before_kobo: number; outcome: "agreed" | "best" | "declined"; total_kobo: number; reply: string };
  };
  shops: { name: string; slug: string; market: string; area: string };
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
    .select("id, price_kobo, message, match_reason, status, created_at, reasoning, shops(name, slug, market, area), products(name, condition, images, specs)")
    .eq("request_id", id)
    .returns<BidRow[]>();

  // Ranking: the offer the buyer chose first, then within budget, then lowest total price.
  const bids = (bidData ?? []).sort((a, b) => {
    const chosen = (x: BidRow) => (x.status === "accepted" ? 0 : 1);
    const fit = (x: BidRow) => (x.reasoning.within_budget === false ? 1 : 0);
    return chosen(a) - chosen(b) || fit(a) - fit(b) || a.reasoning.total_kobo - b.reasoning.total_kobo;
  });
  const open = request.status === "open";

  // Paying and the rest of the deal happen on the order page; here the chosen
  // offer only shows where that stands.
  const accepted = bids.find((b) => b.status === "accepted");
  const escrowOn = isEscrowConfigured();
  const order = accepted && escrowOn ? await orderForBid(accepted.id) : null;
  const stage = accepted ? orderStage(order?.status ?? null) : null;

  const lowest = bids.length ? Math.min(...bids.map((b) => b.reasoning.total_kobo)) : 0;

  // Nothing fits the budget. Every shop then already offered the lowest it
  // allows (see priceBid), so asking them to come down again would change
  // nothing: the honest options are a higher budget or a different item.
  const offered = bids.filter((b) => b.status === "offered");
  const noneFit =
    open && request.budget_kobo !== null && offered.length > 0 && offered.every((b) => b.reasoning.within_budget === false);
  const askedAt = new Date(request.created_at).getTime();
  // eslint-disable-next-line react-hooks/purity -- a server render: "now" is the request time
  const age = Date.now() - askedAt;
  const phase: LivePhase = !open || age >= HARD_LIMIT_MS ? "idle" : age < ASKING_MAX_MS ? "asking" : "trailing";
  const signature = bids.map((b) => `${b.id}:${b.status}`).join(",");
  const statusLabel = open ? "Shops are bidding" : accepted ? "Offer accepted" : "Closed";

  const askingCard = (
    <div className={`${ui.card} ${styles.empty}`}>
      <div className={styles.radar} aria-hidden="true">
        <span />
        <span />
        <svg viewBox="0 0 24 24">
          <path d={SPARKLE} fill="currentColor" />
        </svg>
      </div>
      <div className={styles.emptyText}>
        <h3 className={styles.emptyTitle}>Asking shops near you</h3>
        <p className={ui.muted}>
          Each shop&apos;s sales agent is checking its stock and pricing an offer. Offers appear here as they come in.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <AccountBar name={buyer.displayName} detail="Buyer" />
      <main className={ui.main}>
        <LiveOffers initialPhase={phase} askedAt={askedAt} signature={signature}>
          <div className={`${ui.inner} ${styles.layout}`}>
            {/* Left: the request. Stays in view on desktop while offers scroll. */}
            <aside className={styles.side}>
              <div className={styles.sideInner}>
                <Intro>
                  <Link href="/buyer" className={styles.back}>
                    <span aria-hidden="true">←</span> Ask for something else
                  </Link>
                </Intro>

                <Intro delay={0.05} className={styles.titleRow}>
                  <SectionLabel icon="buyers">Your request</SectionLabel>
                  <span className={`${styles.status} ${open ? styles.statusLive : ""}`}>
                    {open && <span className={styles.statusDot} aria-hidden="true" />}
                    {statusLabel}
                  </span>
                </Intro>

                <Intro delay={0.1}>
                  <h1 className={`${ui.h1} ${styles.title}`}>
                    {request.quantity > 1 ? `${request.quantity} × ` : ""}
                    <em>{request.item}</em>
                  </h1>
                </Intro>

                <Intro delay={0.18} className={styles.ticketWrap}>
                  <div className={styles.glow} aria-hidden="true" />
                  <RequestTicket
                    open={open}
                    offers={bids.filter((b) => b.status === "offered").length}
                    request={{
                      id: request.id,
                      rawInput: request.raw_input,
                      item: request.item,
                      details: request.details,
                      quantity: request.quantity,
                      budgetKobo: request.budget_kobo,
                      area: request.area,
                    }}
                  />
                </Intro>
              </div>
            </aside>

            {/* Right: the offers, compact enough to compare at a glance. */}
            <section className={styles.main} aria-label="Offers">
              <div className={styles.mainHead}>
                <span className={styles.headLeft}>
                  <SectionLabel icon="shops" tone="sky">
                    <UnlessStale fallback="No offers yet">
                      {bids.length === 0
                        ? "No offers yet"
                        : `${bids.length} ${bids.length === 1 ? "shop" : "shops"} answered`}
                    </UnlessStale>
                  </SectionLabel>
                  <WhileAsking>
                    <span className={styles.asking} role="status">
                      <span className={styles.statusDot} aria-hidden="true" />
                      Asking shops near you…
                    </span>
                  </WhileAsking>
                </span>
                {bids.length > 0 && (
                  <UnlessStale>
                    <span className={styles.summary}>
                      From <strong className={ui.money}>{naira(lowest)}</strong>
                      <span className={styles.summaryNote}>· best fit for your budget first</span>
                    </span>
                  </UnlessStale>
                )}
              </div>

              {noneFit && (
                <UnlessStale>
                  {/* Only once shops have stopped answering: a later offer may still fit. */}
                  <WhileAsking
                    otherwise={
                      <div className={styles.overBudget} role="status">
                        <div className={styles.overBudgetText}>
                          <h3 className={styles.overBudgetTitle}>No shop has it for {naira(request.budget_kobo!)}</h3>
                          <p>
                            {offered.length === 1
                              ? "The shop's agent already came down as far as the shop allows. Its offer is "
                              : "Every shop's agent already came down as far as its shop allows. The closest offer is "}
                            <strong className={ui.money}>{naira(lowest)}</strong>, {naira(lowest - request.budget_kobo!)} over
                            your budget.
                          </p>
                        </div>
                        <RaiseBudgetButton
                          request={{
                            id: request.id,
                            item: request.item,
                            details: request.details,
                            quantity: request.quantity,
                            area: request.area,
                          }}
                          toKobo={lowest}
                        />
                      </div>
                    }
                  >
                    {null}
                  </WhileAsking>
                </UnlessStale>
              )}

              {bids.length === 0 && (
                <WhileAsking
                  otherwise={
                    <div className={`${ui.card} ${styles.empty}`}>
                      <div className={styles.emptyText}>
                        <h3 className={styles.emptyTitle}>{open ? "No shop has answered yet" : "No offers came in"}</h3>
                        <p className={ui.muted}>
                          {open
                            ? "No shop near you that stocks this has made an offer. Shops add stock every day, so ask again later or change your request."
                            : "No shop made an offer before this request closed."}
                        </p>
                      </div>
                      {open && <AskAgainButton requestId={request.id} />}
                    </div>
                  }
                >
                  {askingCard}
                </WhileAsking>
              )}

              {bids.length > 0 && (
                <UnlessStale fallback={askingCard}>
                  <StaggerList className={styles.offers}>
                    {bids.map((bid, i) => (
                      <StaggerListItem
                        key={bid.id}
                        index={i}
                        className={`${ui.card} ${styles.offer} ${styles[bid.status]} ${i === 0 && open ? styles.best : ""}`}
                      >
                        <OfferCard
                          bid={bid}
                          best={i === 0 && open}
                          open={open}
                          askedAt={askedAt}
                          tint={AVATAR_TINTS[i % AVATAR_TINTS.length]}
                          requestId={request.id}
                          others={bids.length - 1}
                          escrow={escrowOn}
                          stage={bid.status === "accepted" ? stage : null}
                        />
                      </StaggerListItem>
                    ))}
                  </StaggerList>
                </UnlessStale>
              )}
            </section>
          </div>
        </LiveOffers>
      </main>
      <SiteFooter />
    </>
  );
}

/** One offer, compact: photo, shop, price, chips, the agent's first line.
    "View details" (or a click anywhere on the card) opens it in full. */
function OfferCard({
  bid,
  best,
  open,
  askedAt,
  tint,
  requestId,
  others,
  escrow,
  stage,
}: {
  bid: BidRow;
  best: boolean;
  open: boolean;
  askedAt: number;
  tint: (typeof AVATAR_TINTS)[number];
  requestId: string;
  others: number;
  escrow: boolean;
  /** Set on the offer the buyer accepted: where its order stands. */
  stage: Stage | null;
}) {
  const r = bid.reasoning;
  const c = r.counter;
  const listTotal = r.list_price_kobo * r.quantity;
  const saved = listTotal - r.total_kobo;
  const answeredIn = Math.max(1, Math.round((new Date(bid.created_at).getTime() - askedAt) / 1000));
  const where = (
    <>
      {bid.shops.market} · {bid.shops.area}
      {answeredIn <= QUICK_ANSWER_S && <span className={styles.answered}> · answered in {answeredIn}s</span>}
    </>
  );
  const chips = (
    <div className={styles.chips}>
      <span className={ui.chip}>{bid.products.condition === "new" ? "New" : "Fairly used"}</span>
      {r.within_budget === true && <span className={`${ui.chip} ${ui.chipGreen}`}>Fits your budget</span>}
      {r.within_budget === false && <span className={`${ui.chip} ${ui.chipDanger}`}>Above your budget</span>}
      {saved > 0 && <span className={`${ui.chip} ${ui.chipAgent}`}>Agent took {naira(saved)} off</span>}
      {c && (
        <span className={`${ui.chip} ${c.outcome === "declined" ? "" : ui.chipGreen}`}>
          {c.outcome === "agreed" ? "Counter accepted" : c.outcome === "best" ? "Came down on your counter" : "Counter declined"}
        </span>
      )}
    </div>
  );
  const price = (
    <div className={styles.price}>
      <strong className={`${ui.money} ${styles.amount}`}>{naira(r.total_kobo)}</strong>
      {saved > 0 && <span className={`${ui.money} ${styles.was}`}>{naira(listTotal)}</span>}
      {r.quantity > 1 && <span className={ui.muted}>{naira(bid.price_kobo)} each</span>}
    </div>
  );
  const canAccept = bid.status === "offered" && open;
  const photo = bid.products.images?.[0];
  const offer: AcceptOffer = {
    requestId,
    bidId: bid.id,
    shopName: bid.shops.name,
    productName: bid.products.name,
    photo: photo ?? null,
    totalKobo: r.total_kobo,
    others,
    escrow,
  };

  return (
    <>
      {best && (
        <span className={styles.ribbon}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={SPARKLE} fill="currentColor" />
          </svg>
          <WhileAsking otherwise="Best offer">Best so far</WhileAsking>
        </span>
      )}

      {/* The click-anywhere area: the card itself, not the escrow steps below it. */}
      <div className={styles.hit}>
        <div className={styles.card}>
          <div className={styles.thumb}>
            {photo ? (
              /* eslint-disable-next-line @next/next/no-img-element -- pre-sized product photo */
              <img src={photo} alt="" loading="lazy" />
            ) : (
              <span className={`${styles.thumbLetter} ${styles[tint]}`}>{bid.shops.name.charAt(0)}</span>
            )}
            {bid.products.images.length > 1 && <span className={styles.thumbCount}>+{bid.products.images.length - 1}</span>}
          </div>

          <div className={styles.cardMain}>
            <div className={styles.cardTop}>
              <div className={styles.cardWho}>
                <h3 className={styles.shopName}>{bid.shops.name}</h3>
                <p className={styles.where}>{where}</p>
              </div>
              {price}
            </div>
            <p className={styles.productLine}>{bid.products.name}</p>
            {chips}
            <p className={styles.agentLine}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={SPARKLE} fill="currentColor" />
              </svg>
              <span>{c ? c.reply : bid.message}</span>
            </p>
          </div>
        </div>

        <div className={styles.cardFoot}>
          <OfferPreview
            label={`${possessive(bid.shops.name)} offer`}
            status={bid.status}
            detail={
              <div className={styles.detail}>
                <div className={styles.detailHead}>
                  <span className={`${styles.avatar} ${styles[tint]}`} aria-hidden="true">
                    {bid.shops.name.charAt(0)}
                  </span>
                  <div className={styles.cardWho}>
                    <h2 className={styles.detailShop}>{bid.shops.name}</h2>
                    <p className={styles.where}>{where}</p>
                  </div>
                  <Link href={`/store/${bid.shops.slug}`} className={styles.storeLink}>
                    See the whole store <span aria-hidden="true">→</span>
                  </Link>
                </div>

                <ProductGallery images={bid.products.images ?? []} alt={bid.products.name} size="lg" />

                <div className={styles.detailPriceRow}>
                  <p className={styles.detailProduct}>{bid.products.name}</p>
                  {price}
                </div>
                {chips}

                {(bid.products.specs ?? []).length > 0 && (
                  <div className={styles.detailSection}>
                    <h3 className={styles.detailLabel}>Details</h3>
                    <SpecList specs={bid.products.specs} />
                  </div>
                )}

                <div className={styles.agent}>
                  <span className={styles.agentAvatar} aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d={SPARKLE} fill="currentColor" />
                    </svg>
                  </span>
                  <div className={styles.bubble}>
                    <span className={styles.agentLabel}>{bid.shops.name.split(" ")[0]}&apos;s sales agent</span>
                    <p>{bid.message}</p>
                  </div>
                </div>

                {c && (
                  <div className={styles.counterThread}>
                    <p className={styles.counterMine}>
                      <span className={styles.agentLabel}>You countered</span>
                      <strong className={ui.money}>{naira(c.asked_kobo)}</strong>
                    </p>
                    <div className={styles.agent}>
                      <span className={styles.agentAvatar} aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <path d={SPARKLE} fill="currentColor" />
                        </svg>
                      </span>
                      <div className={styles.bubble}>
                        <span className={styles.agentLabel}>{bid.shops.name.split(" ")[0]}&apos;s sales agent</span>
                        <p>{c.reply}</p>
                      </div>
                    </div>
                  </div>
                )}

                <p className={styles.reason}>
                  <strong>Why it matches:</strong> {bid.match_reason}
                </p>
              </div>
            }
            actions={
              canAccept ? (
                <div className={styles.panelAccept}>
                  <span className={styles.panelTotal}>
                    <span className={ui.muted}>You pay</span>
                    <strong className={ui.money}>{naira(r.total_kobo)}</strong>
                  </span>
                  <div className={styles.footActions}>
                    <CounterButton
                      requestId={requestId}
                      bidId={bid.id}
                      shopName={bid.shops.name}
                      totalKobo={r.total_kobo}
                      countered={!!c}
                    />
                    <AcceptButton offer={offer} />
                  </div>
                </div>
              ) : stage ? (
                <div className={styles.panelAccept}>
                  <span className={styles.chosen}>
                    <span
                      className={`${styles.chosenDot} ${stage.done ? styles.done : ""} ${stage.warn ? styles.warn : ""}`}
                      aria-hidden="true"
                    />
                    You chose this offer · {stage.label}
                  </span>
                  <Link href={orderHref(requestId)} className={`${ui.btnPrimary} ${ui.btnLarge}`}>
                    View order
                  </Link>
                </div>
              ) : (
                <p className={styles.panelNote}>
                  {bid.status === "declined" ? "You chose another shop's offer." : "This request is closed."}
                </p>
              )
            }
          />
          {canAccept && (
            <div className={styles.footActions}>
              <CounterButton
                requestId={requestId}
                bidId={bid.id}
                shopName={bid.shops.name}
                totalKobo={r.total_kobo}
                countered={!!c}
              />
              <AcceptButton offer={offer} />
            </div>
          )}
          {stage && (
            <div className={styles.chosenRow}>
              <span className={styles.chosen}>
                <span
                  className={`${styles.chosenDot} ${stage.done ? styles.done : ""} ${stage.warn ? styles.warn : ""}`}
                  aria-hidden="true"
                />
                {stage.label}
              </span>
              <Link href={orderHref(requestId)} className={`${ui.btnPrimary} ${ui.btnLarge} ${styles.chosenLink}`}>
                View order
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
