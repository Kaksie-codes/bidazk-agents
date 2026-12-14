"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSeller } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { embedTexts, toPgVector } from "@/lib/ai/embed";
import { productEmbeddingText } from "@/lib/demo/reset";
import { CATEGORIES } from "@/lib/demo/seed-data";

export type FormState = { ok: boolean; message: string } | null;

const naira = z.coerce.number().int("Use whole naira.").positive("Must be more than 0.").max(100_000_000);
const toKobo = (n: number) => n * 100;

// ---------------------------------------------------------------- agent settings

const SettingsSchema = z.object({
  agentEnabled: z.boolean(),
  maxDiscountPct: z.coerce.number().min(0, "0 to 50%.").max(50, "0 to 50%."),
});

export async function saveAgentSettings(_prev: FormState, form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const parsed = SettingsSchema.safeParse({
    agentEnabled: form.get("agentEnabled") === "on",
    maxDiscountPct: form.get("maxDiscountPct"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { error } = await createAdminClient()
    .from("shops")
    .update({ agent_enabled: parsed.data.agentEnabled, max_discount_pct: parsed.data.maxDiscountPct })
    .eq("id", seller.shop.id); // only your own shop
  if (error) return { ok: false, message: "Couldn't save. Try again." };

  revalidatePath("/seller");
  return { ok: true, message: parsed.data.agentEnabled ? "Saved. Your agent is answering buyers." : "Saved. Your agent is paused." };
}

// ---------------------------------------------------------------- edit a product

const UpdateSchema = z
  .object({
    productId: z.uuid(),
    price: naira,
    floor: naira,
    stock: z.coerce.number().int().min(0, "Stock can't be negative.").max(100_000),
  })
  .refine((v) => v.floor <= v.price, { message: "The floor can't be higher than the price." });

export async function updateProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const parsed = UpdateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const v = parsed.data;

  const { data, error } = await createAdminClient()
    .from("products")
    .update({ price_kobo: toKobo(v.price), floor_price_kobo: toKobo(v.floor), stock_qty: v.stock, updated_at: new Date().toISOString() })
    .eq("id", v.productId)
    .eq("shop_id", seller.shop.id) // a seller can only edit their own stock
    .select("id");
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  if (!data?.length) return { ok: false, message: "Product not found." };

  revalidatePath("/seller");
  return { ok: true, message: "Saved." };
}

// ---------------------------------------------------------------- add a product

const AddSchema = z
  .object({
    name: z.string().trim().min(3, "Give the item a name.").max(150),
    description: z.string().trim().min(5, "Add a short description.").max(500),
    category: z.enum(CATEGORIES),
    condition: z.enum(["new", "fairly_used"]),
    price: naira,
    floor: naira,
    stock: z.coerce.number().int().min(0).max(100_000),
  })
  .refine((v) => v.floor <= v.price, { message: "The floor can't be higher than the price." });

export async function addProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const seller = await requireSeller();
  const parsed = AddSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const v = parsed.data;

  // Embed now, so buyers' requests can find the item straight away.
  let embedding: number[];
  try {
    [embedding] = await embedTexts([productEmbeddingText(v)], "document");
  } catch (err) {
    console.error("embedding failed:", err);
    return { ok: false, message: "Couldn't add it just now. Try again." };
  }

  const { error } = await createAdminClient()
    .from("products")
    .insert({
      shop_id: seller.shop.id,
      name: v.name,
      description: v.description,
      category: v.category,
      condition: v.condition,
      price_kobo: toKobo(v.price),
      floor_price_kobo: toKobo(v.floor),
      stock_qty: v.stock,
      embedding: toPgVector(embedding),
    });
  if (error) return { ok: false, message: "Couldn't add it. Try again." };

  revalidatePath("/seller");
  return { ok: true, message: `Added “${v.name}”. Your agent can now offer it.` };
}
