import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DELIVERY_WINDOW_SECS,
  INSPECTION_WINDOW_SECS,
  MAX_TOP_UP_KOBO,
  koboToUnits,
} from "@/lib/stellar/config";
import {
  EscrowRuleError,
  act,
  createOutcome,
  getDeal,
  prepareCreate,
  resolve,
  type DealAction,
  type PreparedCreate,
} from "@/lib/stellar/escrow";
import { demoBankTransfer, ensureGas, nairaBalanceKobo, walletFor } from "@/lib/stellar/wallets";

// Orders tie an accepted offer to an escrow deal on Stellar.
//
// The contract decides everything about money. This file picks whose wallet
// signs, records what happened, and copies the deal's state into `orders`
// after every step so pages don't wait on the chain.

export type OrderStatus = "paying" | "funded" | "delivered" | "disputed" | "released" | "refunded" | "cancelled" | "resolved";

export type OrderEvent = { action: string; tx: string; at: string };

export type Order = {
  id: string;
  bid_id: string;
  request_id: string;
  buyer_id: string;
  shop_id: string;
  amount_kobo: number;
  status: OrderStatus;
  pay_tx: string | null;
  deal_id: number | null;
  delivery_deadline: string | null;
  delivered_at: string | null;
  inspection_ends: string | null;
  buyer_refund_kobo: number;
  events: OrderEvent[];
  created_at: string;
  updated_at: string;
};

export type Outcome = { ok: true; message?: string } | { ok: false; error: string };

const ORDER_COLUMNS =
  "id, bid_id, request_id, buyer_id, shop_id, amount_kobo, status, pay_tx, deal_id, delivery_deadline, delivered_at, inspection_ends, buyer_refund_kobo, events, created_at, updated_at";

/** A create transaction is only valid for 5 minutes (the SDK's default), so
 *  after this long an unconfirmed payment can never land. */
const PAY_EXPIRY_MS = 6 * 60 * 1000;
/** A 'paying' row without a hash older than this was abandoned mid-way. */
const ABANDONED_MS = 2 * 60 * 1000;

const db = () => createAdminClient();

export async function orderForBid(bidId: string): Promise<Order | null> {
  const { data } = await db().from("orders").select(ORDER_COLUMNS).eq("bid_id", bidId).maybeSingle<Order>();
  return data;
}

export async function orderById(id: string): Promise<Order | null> {
  const { data } = await db().from("orders").select(ORDER_COLUMNS).eq("id", id).maybeSingle<Order>();
  return data;
}

/** The bid the buyer accepted, if it really is theirs and accepted. */
async function acceptedBid(buyerId: string, bidId: string) {
  const { data } = await db()
    .from("bids")
    .select("id, status, shop_id, product_id, request_id, reasoning, requests!inner(buyer_id, quantity)")
    .eq("id", bidId)
    .maybeSingle<{
      id: string;
      status: string;
      shop_id: string;
      product_id: string;
      request_id: string;
      reasoning: { total_kobo: number };
      requests: { buyer_id: string; quantity: number };
    }>();
  if (!data || data.status !== "accepted" || data.requests.buyer_id !== buyerId) return null;
  return data;
}

/** Copies the deal's on-chain state into the order row, adding an event. */
async function sync(orderId: string, dealId: bigint, event?: Omit<OrderEvent, "at">) {
  const deal = await getDeal(dealId);
  const current = await orderById(orderId);
  const events = [...(current?.events ?? []), ...(event ? [{ ...event, at: new Date().toISOString() }] : [])];
  const { error } = await db()
    .from("orders")
    .update({
      status: deal.status,
      deal_id: Number(dealId),
      delivery_deadline: deal.deliveryDeadline.toISOString(),
      delivered_at: deal.deliveredAt?.toISOString() ?? null,
      inspection_ends: deal.inspectionEnds?.toISOString() ?? null,
      buyer_refund_kobo: deal.buyerRefundKobo,
      events,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);
  if (error) throw new Error(`save order: ${error.message}`);
}

// ---------------------------------------------------------------- buyer: wallet

/** The buyer's wallet balance and what this order still needs. */
export async function buyerFunds(buyerId: string, amountKobo: number) {
  const kp = await walletFor({ accountId: buyerId });
  const balance = await nairaBalanceKobo(kp.publicKey());
  return { address: kp.publicKey(), balanceKobo: balance, shortKobo: Math.max(0, amountKobo - balance) };
}

/** Demo bank transfer: adds exactly what's missing to pay for this offer. */
export async function topUpForBid(buyerId: string, bidId: string): Promise<Outcome> {
  const bid = await acceptedBid(buyerId, bidId);
  if (!bid) return { ok: false, error: "That offer isn't one you accepted." };
  const { address, shortKobo } = await buyerFunds(buyerId, bid.reasoning.total_kobo);
  if (shortKobo === 0) return { ok: true, message: "You already have enough in your wallet." };
  if (shortKobo > MAX_TOP_UP_KOBO) return { ok: false, error: "That's more than the demo bank can send at once." };
  await demoBankTransfer(address, shortKobo);
  return { ok: true, message: "Transfer received. Your wallet is ready." };
}

// ---------------------------------------------------------------- buyer: pay

/**
 * Pays an accepted offer into escrow, exactly once.
 *
 * The order row is inserted before anything is signed (bid_id is unique, so a
 * second click or tab is refused), and the signed transaction's hash is saved
 * before it is sent. If anything dies after sending, the next attempt asks
 * the network what happened to that hash instead of paying again.
 */
export async function payForBid(buyerId: string, bidId: string): Promise<Outcome> {
  const bid = await acceptedBid(buyerId, bidId);
  if (!bid) return { ok: false, error: "That offer isn't one you accepted." };
  const amount = bid.reasoning.total_kobo;

  const existing = await orderForBid(bidId);
  if (existing && existing.status !== "paying") return { ok: true, message: "Already paid into escrow." };
  if (existing) {
    const recovered = await recoverPayment(existing);
    if (recovered) return recovered;
  }

  const buyer = await walletFor({ accountId: buyerId });
  if ((await nairaBalanceKobo(buyer.publicKey())) < amount) {
    return { ok: false, error: "Your wallet doesn't have enough yet. Add money from your bank first." };
  }
  const shop = await walletFor({ shopId: bid.shop_id });
  await ensureGas(buyer);

  const { data: order, error } = await db()
    .from("orders")
    .insert({ bid_id: bidId, request_id: bid.request_id, buyer_id: buyerId, shop_id: bid.shop_id, amount_kobo: amount })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") return { ok: false, error: "This payment is already in progress." };
    throw new Error(`create order: ${error.message}`);
  }

  let prepared: PreparedCreate;
  try {
    prepared = await prepareCreate(buyer, {
      seller: shop.publicKey(),
      item: parseInt(order.id.slice(0, 8), 16), // opaque reference to this order
      amountUnits: koboToUnits(amount),
      deliverySecs: DELIVERY_WINDOW_SECS,
      inspectionSecs: INSPECTION_WINDOW_SECS,
    });
  } catch (err) {
    await db().from("orders").delete().eq("id", order.id); // nothing was signed: safe to forget
    return failure(err);
  }

  await db().from("orders").update({ pay_tx: prepared.hash }).eq("id", order.id);

  try {
    const { dealId } = await prepared.send();
    await finishPayment(order.id, dealId, prepared.hash, bid.product_id, bid.requests.quantity);
    return { ok: true, message: "Paid. Your money is held in escrow." };
  } catch (err) {
    // Unknown whether it landed: ask the network rather than guess.
    const outcome = await createOutcome(prepared.hash).catch(() => "pending" as const);
    if (typeof outcome === "object") {
      await finishPayment(order.id, outcome.dealId, prepared.hash, bid.product_id, bid.requests.quantity);
      return { ok: true, message: "Paid. Your money is held in escrow." };
    }
    if (outcome === "failed") await db().from("orders").delete().eq("id", order.id);
    return failure(err);
  }
}

/** Settles a 'paying' row left by an earlier attempt. Returns an outcome to
 *  stop at, or null to go ahead and pay. */
async function recoverPayment(order: Order): Promise<Outcome | null> {
  const age = Date.now() - new Date(order.updated_at).getTime();
  if (order.pay_tx) {
    const outcome = await createOutcome(order.pay_tx);
    if (typeof outcome === "object") {
      await finishPayment(order.id, outcome.dealId, order.pay_tx);
      return { ok: true, message: "Paid. Your money is held in escrow." };
    }
    if (outcome === "pending" && age < PAY_EXPIRY_MS) {
      return { ok: false, error: "Your payment is still confirming on Stellar. Give it a few seconds." };
    }
  } else if (age < ABANDONED_MS) {
    return { ok: false, error: "This payment is already in progress." };
  }
  await db().from("orders").delete().eq("id", order.id); // it can never land
  return null;
}

async function finishPayment(orderId: string, dealId: bigint, tx: string, productId?: string, quantity = 1) {
  await sync(orderId, dealId, { action: "paid", tx });
  if (productId) {
    // Sold: take it off the shelf so the agent doesn't offer it again.
    const { data } = await db().from("products").select("stock_qty").eq("id", productId).single();
    if (data) await db().from("products").update({ stock_qty: Math.max(0, data.stock_qty - quantity) }).eq("id", productId);
  }
}

// ---------------------------------------------------------------- moving the deal on

type Actor = { buyerId: string } | { shopId: string };

/** Which steps each side may take from this app. The contract checks again. */
const ALLOWED: Record<"buyer" | "shop", DealAction[]> = {
  buyer: ["confirm", "dispute", "claim_refund", "claim_release"],
  shop: ["mark_delivered", "cancel", "claim_release", "claim_refund"],
};

const DONE: Record<DealAction, string> = {
  mark_delivered: "Marked as delivered. The buyer can now check the item.",
  confirm: "Payment released to the shop.",
  dispute: "Problem reported. The Bidazk referee will settle it.",
  cancel: "Order cancelled. The buyer has their money back.",
  claim_release: "The check window is over: payment released to the shop.",
  claim_refund: "The delivery deadline passed: money returned to the buyer.",
};

export async function orderStep(orderId: string, actor: Actor, action: DealAction): Promise<Outcome> {
  const order = await orderById(orderId);
  const side = "buyerId" in actor ? "buyer" : "shop";
  const owns = order && ("buyerId" in actor ? order.buyer_id === actor.buyerId : order.shop_id === actor.shopId);
  if (!order || !owns || order.deal_id === null) return { ok: false, error: "That order isn't yours." };
  if (!ALLOWED[side].includes(action)) return { ok: false, error: "You can't take that step on this order." };

  try {
    const signer = await walletFor("buyerId" in actor ? { accountId: actor.buyerId } : { shopId: actor.shopId });
    await ensureGas(signer);
    const tx = await act(signer, action, BigInt(order.deal_id));
    await sync(order.id, BigInt(order.deal_id), { action, tx });
    return { ok: true, message: DONE[action] };
  } catch (err) {
    // Someone else may have moved it first; refresh our copy either way.
    await sync(order.id, BigInt(order.deal_id)).catch(() => {});
    return failure(err);
  }
}

/** The referee splits a disputed order. `buyerShareKobo` goes back to the
 *  buyer, the rest to the shop. */
export async function settleDispute(orderId: string, buyerShareKobo: number): Promise<Outcome> {
  const order = await orderById(orderId);
  if (!order || order.deal_id === null) return { ok: false, error: "No such order." };
  if (!Number.isInteger(buyerShareKobo) || buyerShareKobo < 0 || buyerShareKobo > order.amount_kobo) {
    return { ok: false, error: "The buyer's share must be between ₦0 and the order total." };
  }
  try {
    const tx = await resolve(BigInt(order.deal_id), koboToUnits(buyerShareKobo));
    await sync(order.id, BigInt(order.deal_id), { action: "resolve", tx });
    return { ok: true, message: "Dispute settled." };
  } catch (err) {
    await sync(order.id, BigInt(order.deal_id)).catch(() => {});
    return failure(err);
  }
}

function failure(err: unknown): Outcome {
  if (err instanceof EscrowRuleError) return { ok: false, error: err.message };
  console.error("escrow step failed:", err);
  return { ok: false, error: "Stellar didn't confirm that step. Please try again." };
}
