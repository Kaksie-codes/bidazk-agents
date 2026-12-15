"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAccount } from "@/lib/auth/dal";
import { orderStep, payForBid, settleDispute, topUpForBid, type Outcome } from "@/lib/escrow/orders";
import type { DealAction } from "@/lib/stellar/escrow";

// Every action checks who is logged in here; lib/escrow/orders.ts then checks
// the order belongs to them, and the contract checks the signature again.

function refresh() {
  revalidatePath("/buyer", "layout");
  revalidatePath("/seller", "layout");
  revalidatePath("/referee");
}

async function guarded(run: () => Promise<Outcome>): Promise<Outcome> {
  try {
    return await run();
  } catch (err) {
    console.error("escrow action failed:", err);
    return { ok: false, error: "Something went wrong talking to Stellar. Please try again." };
  } finally {
    refresh();
  }
}

export async function topUp(bidId: string): Promise<Outcome> {
  const me = await getCurrentAccount();
  if (me?.role !== "buyer") return { ok: false, error: "Log in as the buyer first." };
  return guarded(() => topUpForBid(me.id, bidId));
}

export async function payIntoEscrow(bidId: string): Promise<Outcome> {
  const me = await getCurrentAccount();
  if (me?.role !== "buyer") return { ok: false, error: "Log in as the buyer first." };
  return guarded(() => payForBid(me.id, bidId));
}

export async function takeStep(orderId: string, action: DealAction): Promise<Outcome> {
  const me = await getCurrentAccount();
  if (me?.role === "buyer") return guarded(() => orderStep(orderId, { buyerId: me.id }, action));
  if (me?.role === "seller") return guarded(() => orderStep(orderId, { shopId: me.shop.id }, action));
  return { ok: false, error: "Log in first." };
}

export async function settle(orderId: string, buyerShareKobo: number): Promise<Outcome> {
  const me = await getCurrentAccount();
  if (me?.role !== "referee") return { ok: false, error: "Only the Bidazk referee can settle disputes." };
  return guarded(() => settleDispute(orderId, buyerShareKobo));
}
