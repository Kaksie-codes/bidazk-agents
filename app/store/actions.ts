"use server";

import { revalidatePath } from "next/cache";
import { getOrCreateBuyer } from "@/lib/auth/guest";
import { createAdminClient } from "@/lib/supabase/admin";
import { naira } from "@/lib/bidding/price";

export type StoreOrderResult = { ok: true; requestId: string } | { ok: false; error: string };

/**
 * Order one item straight from a shop's store link, at its listed price.
 *
 * A store order is the marketplace's own deal with the haggling skipped: a
 * one-item request, one offer from this shop at its list price, accepted at
 * once. Everything after that (the order page, escrow, delivery, disputes) is
 * the same code a bid goes through, and the shop sees it with its other sales.
 *
 * Three writes, and supabase-js has no transaction: if the offer or the
 * accept fails, the request is deleted again (the offer goes with it, on
 * cascade), so a failed order leaves nothing behind. Moving this into one
 * Postgres function would make it atomic; worth doing when migrations next run.
 */
export async function orderFromStore(productId: string): Promise<StoreOrderResult> {
  if (typeof productId !== "string" || !/^[0-9a-f-]{36}$/i.test(productId)) return { ok: false, error: "Item not found." };

  // A visitor gets a guest buyer account here, the same as asking for something.
  const who = await getOrCreateBuyer();
  if (!who.ok) return { ok: false, error: who.error };
  const buyer = who.buyer;

  const db = createAdminClient();
  const { data: product } = await db
    .from("products")
    .select("id, shop_id, name, price_kobo, stock_qty, shops(name, slug, area)")
    .eq("id", productId)
    .maybeSingle<{
      id: string;
      shop_id: string;
      name: string;
      price_kobo: number;
      stock_qty: number;
      shops: { name: string; slug: string; area: string };
    }>();
  if (!product) return { ok: false, error: "This item is no longer listed." };
  if (product.stock_qty < 1) return { ok: false, error: "Sorry, this item just sold out." };

  const { data: request, error: reqErr } = await db
    .from("requests")
    .insert({
      buyer_id: buyer.id,
      input_kind: "text",
      raw_input: `Ordered from ${product.shops.name}'s store link`,
      item: product.name,
      quantity: 1,
      area: product.shops.area,
    })
    .select("id")
    .single();
  if (reqErr || !request) {
    console.error("store order: request failed:", reqErr);
    return { ok: false, error: "Couldn't place the order. Please try again." };
  }

  const undo = async (why: string, err: unknown) => {
    console.error(`store order: ${why}:`, err);
    await db.from("requests").delete().eq("id", request.id);
    return { ok: false as const, error: "Couldn't place the order. Please try again." };
  };

  const price = product.price_kobo;
  const { data: bid, error: bidErr } = await db
    .from("bids")
    .insert({
      request_id: request.id,
      shop_id: product.shop_id,
      product_id: product.id,
      price_kobo: price,
      message: `Thanks for ordering from our store. This is our listed price.`,
      match_reason: `Chosen by the buyer on ${product.shops.name}'s store link.`,
      similarity: 1,
      reasoning: {
        list_price_kobo: price,
        unit_price_kobo: price,
        total_kobo: price,
        quantity: 1,
        within_budget: null,
        source: "store",
        // Shown to the shop with its other sales, like an agent's price steps.
        steps: [{ rule: "Store link", detail: `Ordered from your store link at your listed price, ${naira(price)}` }],
      },
    })
    .select("id")
    .single();
  if (bidErr || !bid) return undo("offer failed", bidErr);

  const { data: accepted, error: accErr } = await db.rpc("accept_bid", { p_bid_id: bid.id, p_buyer_id: buyer.id });
  if (accErr || !accepted) return undo("accept failed", accErr ?? "not accepted");

  revalidatePath("/buyer");
  revalidatePath("/seller", "layout");
  return { ok: true, requestId: request.id };
}
