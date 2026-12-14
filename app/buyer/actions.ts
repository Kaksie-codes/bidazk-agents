"use server";

import { z } from "zod";
import { requireBuyer } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { embedTexts, toPgVector } from "@/lib/ai/embed";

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
  const buyer = await requireBuyer();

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

  return { ok: true, requestId: data.id };
}
