"use server";

import { z } from "zod";
import { requireBuyer } from "@/lib/auth/dal";
import { getOrCreateBuyer } from "@/lib/auth/guest";
import { createAdminClient } from "@/lib/supabase/admin";
import { embedTexts, toPgVector } from "@/lib/ai/embed";
import { runAgents } from "@/lib/agents/run";
import { needsReask } from "@/lib/bidding/reask";
import { revalidatePath } from "next/cache";
import { after } from "next/server";

/** Run the shops' agents after the response is sent: the buyer moves on to
    the offers page at once and watches offers arrive. A failure is logged;
    the page offers "Ask shops again". The work counts against the route's
    maxDuration (60 s on the buyer pages).

    Follow-up: nothing records when the agents have finished, so the request
    page guesses (live-offers.tsx). A requests.bidding_status column
    ('asking' | 'done' | 'failed'), set here before and after runAgents,
    would let the page stop exactly when shops are done and show a real
    "the shops couldn't answer" state. It needs a migration. */
function askShopsInBackground(requestId: string) {
  after(async () => {
    try {
      await runAgents(createAdminClient(), requestId);
    } catch (err) {
      console.error("agents failed:", err);
    }
  });
}

// The buyer may have edited the AI's card, so everything is validated again.
const SendSchema = z.object({
  inputKind: z.enum(["voice", "photo", "text"]),
  heard: z.string().max(2000),
  item: z.string().trim().min(1, "Say what the item is.").max(200),
  details: z.string().trim().max(500),
  quantity: z.number().int().min(1).max(1000),
  budgetNaira: z.number().int().positive().max(1_000_000_000).nullable(),
  area: z.string().trim().max(120).nullable(),
  searchText: z.string().trim().max(300),
});

export type SendInput = z.infer<typeof SendSchema>;
export type SendResult = { ok: true; requestId: string } | { ok: false; error: string };

export async function sendRequest(input: SendInput): Promise<SendResult> {
  const who = await getOrCreateBuyer();
  if (!who.ok) return { ok: false, error: who.error };
  const buyer = who.buyer;

  const parsed = SendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the details." };
  const r = parsed.data;

  // Embed what the buyer wants, so shops' stock can be matched by meaning.
  const query = [r.searchText || r.item, r.details].filter(Boolean).join(". ");
  let embedding: number[];
  try {
    [embedding] = await embedTexts([query], "query");
  } catch (err) {
    console.error("embedding failed:", err);
    return { ok: false, error: "Couldn't send just now. Please try again." };
  }

  const { data, error } = await createAdminClient()
    .from("requests")
    .insert({
      buyer_id: buyer.id,
      input_kind: r.inputKind,
      raw_input: r.heard || null,
      item: r.item,
      details: r.details || null,
      quantity: r.quantity,
      budget_kobo: r.budgetNaira === null ? null : r.budgetNaira * 100,
      area: r.area || null,
      embedding: toPgVector(embedding),
    })
    .select("id")
    .single();
  if (error) {
    console.error("insert request failed:", error);
    return { ok: false, error: "Couldn't save your request. Please try again." };
  }

  // Shops' agents answer in the background; offers appear on the request
  // page as each shop's agent finishes.
  askShopsInBackground(data.id);
  return { ok: true, requestId: data.id };
}

/** Re-run the agents for one of the buyer's own open requests. */
export async function askShopsAgain(requestId: string): Promise<{ ok: boolean; error?: string }> {
  const buyer = await requireBuyer();
  const db = createAdminClient();
  const { data: request } = await db
    .from("requests")
    .select("id, status")
    .eq("id", requestId)
    .eq("buyer_id", buyer.id) // only your own requests
    .maybeSingle();
  if (!request) return { ok: false, error: "Request not found." };
  if (request.status !== "open") return { ok: false, error: "This request is already closed." };
  askShopsInBackground(requestId);
  return { ok: true };
}

/** Accept one offer. The database does it atomically and checks ownership. */
export async function acceptBid(requestId: string, bidId: string): Promise<{ ok: boolean; error?: string }> {
  const buyer = await requireBuyer();
  const { data, error } = await createAdminClient().rpc("accept_bid", { p_bid_id: bidId, p_buyer_id: buyer.id });
  if (error) {
    console.error("accept failed:", error);
    return { ok: false, error: "Couldn't accept that offer. Please try again." };
  }
  if (!data) return { ok: false, error: "This offer is no longer available." };
  revalidatePath(`/buyer/requests/${requestId}`, "layout"); // the offers and the order page under it
  return { ok: true };
}

const EditSchema = z.object({
  item: z.string().trim().min(1, "Say what the item is.").max(200),
  details: z.string().trim().max(500),
  quantity: z.number().int().min(1, "Quantity must be at least 1.").max(1000),
  budgetNaira: z.number().int().positive().max(1_000_000_000).nullable(),
  area: z.string().trim().max(120).nullable(),
});

export type EditInput = z.infer<typeof EditSchema>;
export type EditResult = { ok: true; reasked: boolean } | { ok: false; error: string };

/**
 * Change one of the buyer's own open requests.
 *
 * Offers are priced for exactly what was asked, so changing the item, the
 * details, the quantity or the budget makes every current offer stale: those
 * are deleted and the shops' agents answer the new version. (A shop can bid
 * once per request, so the old bid must go before it can bid again.) The area
 * alone does not change what shops stock or how they price, so editing only
 * the area keeps the offers.
 */
/**
 * The budget went up (or was removed) and the offers stay: only whether each
 * one fits the new budget changes. A handful of rows per request, so one
 * update each is fine.
 */
async function reflagBudget(requestId: string, budgetKobo: number | null) {
  const db = createAdminClient();
  const { data: bids } = await db
    .from("bids")
    .select("id, reasoning")
    .eq("request_id", requestId)
    .eq("status", "offered")
    .returns<{ id: string; reasoning: { total_kobo: number } & Record<string, unknown> }[]>();
  await Promise.all(
    (bids ?? []).map((b) =>
      db
        .from("bids")
        .update({
          reasoning: { ...b.reasoning, within_budget: budgetKobo === null ? null : b.reasoning.total_kobo <= budgetKobo },
        })
        .eq("id", b.id)
        .eq("status", "offered")
        .then(({ error }) => error && console.error("re-flagging an offer failed:", error)),
    ),
  );
}

export async function updateRequest(requestId: string, input: EditInput): Promise<EditResult> {
  const buyer = await requireBuyer();
  const parsed = EditSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the details." };
  const next = parsed.data;

  const db = createAdminClient();
  const { data: current } = await db
    .from("requests")
    .select("id, item, details, quantity, budget_kobo, area, status")
    .eq("id", requestId)
    .eq("buyer_id", buyer.id) // only your own requests
    .maybeSingle();
  if (!current) return { ok: false, error: "Request not found." };
  if (current.status !== "open") return { ok: false, error: "You've already accepted an offer for this request." };

  const budgetKobo = next.budgetNaira === null ? null : next.budgetNaira * 100;
  const whatChanged = next.item !== current.item || (next.details || null) !== current.details;
  const reask = needsReask(
    { item: current.item, details: current.details, quantity: current.quantity, budgetKobo: current.budget_kobo },
    { item: next.item, details: next.details, quantity: next.quantity, budgetKobo },
  );

  const patch: Record<string, unknown> = {
    item: next.item,
    details: next.details || null,
    quantity: next.quantity,
    budget_kobo: budgetKobo,
    area: next.area || null,
  };
  // Re-embed only when the words that search shops' stock changed.
  if (whatChanged) {
    try {
      const [embedding] = await embedTexts([[next.item, next.details].filter(Boolean).join(". ")], "query");
      patch.embedding = toPgVector(embedding);
    } catch (err) {
      console.error("embedding failed:", err);
      return { ok: false, error: "Couldn't save just now. Please try again." };
    }
  }

  // Conditional write: if an offer was accepted in the meantime (another
  // tab), the request is no longer open and nothing changes.
  const { data: saved, error } = await db
    .from("requests")
    .update(patch)
    .eq("id", requestId)
    .eq("buyer_id", buyer.id)
    .eq("status", "open")
    .select("id");
  if (error) {
    console.error("update request failed:", error);
    return { ok: false, error: "Couldn't save your changes. Please try again." };
  }
  if (!saved?.length) return { ok: false, error: "You've already accepted an offer for this request." };

  if (reask) {
    // Only offers still on the table; an accepted one is never touched.
    const { error: delErr } = await db.from("bids").delete().eq("request_id", requestId).eq("status", "offered");
    if (delErr) console.error("clearing old offers failed:", delErr);
    askShopsInBackground(requestId);
  } else if (budgetKobo !== current.budget_kobo) {
    await reflagBudget(requestId, budgetKobo);
  }

  revalidatePath(`/buyer/requests/${requestId}`);
  revalidatePath("/buyer");
  return { ok: true, reasked: reask };
}
