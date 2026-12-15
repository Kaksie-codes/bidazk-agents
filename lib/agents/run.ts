import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { reviewCandidates } from "@/lib/ai/match-review";
import { priceBid, type PriceResult } from "@/lib/bidding/price";
import type { Spec } from "@/lib/catalog";


// Runs every matching shop's agent for one request:
//   1. vector search for products close in meaning (pgvector)
//   2. AI check: drop wrong items, write the reason and the message (Gemini)
//   3. price rules set each bid (plain code), one bid per shop
//   4. save; the database refuses any bid under the floor
// Steps 2-4 run per shop, in parallel, so offers arrive one by one.
// Safe to run twice: a shop that already bid on a request is skipped.

const MATCH_COUNT = 10; // more candidates = slower AI check, little gain
const MIN_SIMILARITY = 0.55;

type RequestRow = {
  id: string;
  item: string;
  details: string | null;
  quantity: number;
  budget_kobo: number | null;
  area: string | null;
  embedding: string;
};

type ProductRow = {
  id: string;
  name: string;
  description: string;
  condition: "new" | "fairly_used";
  specs: Spec[];
  price_kobo: number;
  floor_price_kobo: number;
  stock_qty: number;
  shop_id: string;
  shops: { name: string; market: string; max_discount_pct: number; agent_enabled: boolean };
};

export type AgentRunResult = { candidates: number; relevant: number; bids: number };

export async function runAgents(db: SupabaseClient, requestId: string): Promise<AgentRunResult> {
  const { data: request, error: reqErr } = await db
    .from("requests")
    .select("id, item, details, quantity, budget_kobo, area, embedding")
    .eq("id", requestId)
    .single<RequestRow>();
  if (reqErr || !request) throw new Error(`request not found: ${reqErr?.message}`);

  // 1. Search by meaning.
  const { data: matches, error: matchErr } = await db.rpc("match_products", {
    query_embedding: request.embedding,
    match_count: MATCH_COUNT,
    min_similarity: MIN_SIMILARITY,
  });
  if (matchErr) throw new Error(`match failed: ${matchErr.message}`);
  const similarity = new Map<string, number>(
    (matches as { product_id: string; similarity: number }[]).map((m) => [m.product_id, m.similarity]),
  );
  if (similarity.size === 0) return { candidates: 0, relevant: 0, bids: 0 };

  const { data: products, error: prodErr } = await db
    .from("products")
    .select("id, name, description, condition, specs, price_kobo, floor_price_kobo, stock_qty, shop_id, shops(name, market, max_discount_pct, agent_enabled)")
    .in("id", [...similarity.keys()])
    .returns<ProductRow[]>();
  if (prodErr) throw new Error(`load products failed: ${prodErr.message}`);

  // Enough stock for the quantity asked, agent still on, and no bid yet from this shop.
  const { data: existing } = await db.from("bids").select("shop_id").eq("request_id", requestId);
  const alreadyBid = new Set((existing ?? []).map((b: { shop_id: string }) => b.shop_id));
  const candidates = products.filter(
    (p) => p.stock_qty >= request.quantity && p.shops.agent_enabled && !alreadyBid.has(p.shop_id),
  );
  if (candidates.length === 0) return { candidates: 0, relevant: 0, bids: 0 };

  // 2-4. Each shop's agent works on its own, in parallel: it checks its own
  // products, prices the best one and saves its offer the moment it's done.
  // Offers then reach the buyer one by one, and one slow or failing shop
  // never holds up or breaks the others.
  const byShop = new Map<string, ProductRow[]>();
  for (const p of candidates) byShop.set(p.shop_id, [...(byShop.get(p.shop_id) ?? []), p]);

  const results = await Promise.allSettled(
    [...byShop.values()].map((products) => withOneRetry(() => runShopAgent(db, request, products, similarity))),
  );
  const failed = results.filter((r) => r.status === "rejected");
  for (const f of failed) console.error("shop agent failed:", (f as PromiseRejectedResult).reason);
  // Only an outright failure (every shop errored) is an error for the caller.
  if (failed.length === results.length) throw new Error("every shop agent failed");

  const done = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  return {
    candidates: candidates.length,
    relevant: done.reduce((n, r) => n + r.relevant, 0),
    bids: done.reduce((n, r) => n + r.bid, 0),
  };
}

/** One shop's agent: AI check of its candidates, price rules, save one offer. */
async function runShopAgent(
  db: SupabaseClient,
  request: RequestRow,
  products: ProductRow[],
  similarity: Map<string, number>,
): Promise<{ relevant: number; bid: 0 | 1 }> {
  // 2. AI check.
  const reviews = await reviewCandidates(
    { item: request.item, details: request.details, quantity: request.quantity, area: request.area },
    products.map((p) => ({
      ref: p.id,
      shopName: p.shops.name,
      market: p.shops.market,
      name: p.name,
      description: p.description,
      condition: p.condition,
      specs: p.specs,
    })),
  );
  const relevant = products.filter((p) => reviews.get(p.id)?.relevant);

  // 3. Price each relevant product and keep the shop's best one:
  //    within budget first, then the closest match.
  let best: { product: ProductRow; price: PriceResult; sim: number } | null = null;
  for (const product of relevant) {
    const price = priceBid({
      listPriceKobo: product.price_kobo,
      floorPriceKobo: product.floor_price_kobo,
      maxDiscountPct: Number(product.shops.max_discount_pct),
      budgetKobo: request.budget_kobo,
      quantity: request.quantity,
    });
    const sim = similarity.get(product.id) ?? 0;
    if (!best || isBetter({ price, sim }, best)) best = { product, price, sim };
  }
  if (!best) return { relevant: 0, bid: 0 };

  // The agents run in the background now, so the buyer may have accepted an
  // offer (or changed the request) while this shop was thinking. Don't add
  // an offer to a request that is no longer open.
  const { data: still } = await db.from("requests").select("status").eq("id", request.id).maybeSingle();
  if (still?.status !== "open") return { relevant: relevant.length, bid: 0 };

  // 4. Save. price_kobo is per unit: the database checks it against the floor.
  const { product, price, sim } = best;
  const review = reviews.get(product.id)!;
  const { error } = await db.from("bids").upsert(
    {
      request_id: request.id,
      shop_id: product.shop_id,
      product_id: product.id,
      price_kobo: price.unitPriceKobo,
      message: review.message,
      match_reason: review.match_reason,
      similarity: sim,
      reasoning: {
        list_price_kobo: product.price_kobo,
        unit_price_kobo: price.unitPriceKobo,
        total_kobo: price.totalKobo,
        quantity: request.quantity,
        within_budget: price.withinBudget,
        steps: price.steps, // includes the floor: shown to the merchant only
      },
    },
    { onConflict: "request_id,shop_id", ignoreDuplicates: true },
  );
  if (error) throw new Error(`save bid failed: ${error.message}`);
  return { relevant: relevant.length, bid: 1 };
}

/** One shop's agent failing (a model error, or a reply that doesn't parse)
    shouldn't lose that shop's offer: try once more after a short pause.
    With every shop calling the model at once, occasional failures happen. */
async function withOneRetry<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    console.warn("shop agent failed, retrying once:", err instanceof Error ? err.message : err);
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 700));
    return run();
  }
}

function isBetter(a: { price: PriceResult; sim: number }, b: { price: PriceResult; sim: number }): boolean {
  const fits = (p: PriceResult) => (p.withinBudget === false ? 0 : 1);
  if (fits(a.price) !== fits(b.price)) return fits(a.price) > fits(b.price);
  return a.sim > b.sim;
}
