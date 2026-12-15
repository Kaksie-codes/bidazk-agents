"use server";

import { z } from "zod";
import { requireBuyer } from "@/lib/auth/dal";
import { getOrCreateBuyer } from "@/lib/auth/guest";
import { createAdminClient } from "@/lib/supabase/admin";
import { embedTexts, toPgVector } from "@/lib/ai/embed";
import { runAgents } from "@/lib/agents/run";
import { revalidatePath } from "next/cache";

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

  // Shops' agents answer straight away. If that fails, the request is still
  // saved and the buyer can ask the shops again from the request page.
  try {
    await runAgents(createAdminClient(), data.id);
  } catch (err) {
    console.error("agents failed:", err);
  }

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
  try {
    await runAgents(db, requestId);
  } catch (err) {
    console.error("agents failed:", err);
    return { ok: false, error: "The shops' agents couldn't answer just now. Please try again." };
  }
  revalidatePath(`/buyer/requests/${requestId}`);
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
  revalidatePath(`/buyer/requests/${requestId}`);
  return { ok: true };
}
