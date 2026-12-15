import type { SupabaseClient } from "@supabase/supabase-js";
import { toPgVector } from "@/lib/ai/embed";
import { hashPassword } from "@/lib/auth/password";
import { seedVectors } from "./embedding-cache";
import { DEMO_BUYERS, DEMO_PASSWORD, DEMO_REFEREE, SEED_SHOPS, seedImages, type SeedProduct } from "./seed-data";

export const PRODUCT_IMAGE_BUCKET = "product-images";

const toKobo = (naira: number) => naira * 100;

/** The text a product is embedded from: what a buyer might say about it.
 *  Details are included so "size 43" or "256GB" pulls the right items closer. */
export function productEmbeddingText(
  p: Pick<SeedProduct, "name" | "description" | "category" | "condition" | "specs">,
): string {
  const condition = p.condition === "fairly_used" ? "fairly used (tokunbo, okrika)" : "brand new";
  const specs = p.specs.map((s) => `${s.label}: ${s.value}`).join(". ");
  return `${p.name}. ${condition}. ${p.category}. ${p.description}${specs ? ` ${specs}.` : ""}`;
}

/**
 * Wipes all demo data and restores the 12 seed shops, their products and the
 * demo accounts. Used by `pnpm seed` and, later, the "Reset demo" button.
 *
 * Embeddings come from lib/demo/seed-embeddings.json; only products whose
 * text changed since it was built go to Gemini. They are gathered BEFORE
 * anything is deleted, so if Gemini fails the existing data is left untouched.
 */
export async function resetDemo(db: SupabaseClient) {
  const allProducts = SEED_SHOPS.flatMap((s) => s.products);
  const { vectors, embedded } = await seedVectors(allProducts.map(productEmbeddingText));

  // Deleting shops cascades to their products, seller accounts and bids.
  // Deleting accounts cascades to buyers' requests.
  await check(db.from("accounts").delete().not("id", "is", null), "clear accounts");
  await clearUploadedImages(db);
  await check(db.from("shops").delete().not("id", "is", null), "clear shops");

  const shops = await check(
    db
      .from("shops")
      .insert(
        SEED_SHOPS.map((s) => ({
          slug: s.slug,
          name: s.name,
          owner_name: s.ownerName,
          market: s.market,
          area: s.area,
          description: s.description,
          max_discount_pct: s.maxDiscountPct,
          agent_enabled: s.agentEnabled,
        })),
      )
      .select("id, slug"),
    "insert shops",
  );
  const shopId = new Map(shops.map((s: { id: string; slug: string }) => [s.slug, s.id]));

  let i = 0;
  const productRows = SEED_SHOPS.flatMap((s) =>
    s.products.map((p) => ({
      shop_id: shopId.get(s.slug),
      name: p.name,
      description: p.description,
      category: p.category,
      condition: p.condition,
      price_kobo: toKobo(p.price),
      floor_price_kobo: toKobo(p.floor),
      stock_qty: p.stock,
      images: seedImages(p.image),
      specs: p.specs,
      embedding: toPgVector(vectors[i++]),
    })),
  );
  await check(db.from("products").insert(productRows), "insert products");

  const accountRows = [
    ...DEMO_BUYERS.map((b) => ({
      username: b.username,
      password_hash: hashPassword(DEMO_PASSWORD),
      role: "buyer",
      display_name: b.displayName,
      shop_id: null,
    })),
    {
      username: DEMO_REFEREE.username,
      password_hash: hashPassword(DEMO_PASSWORD),
      role: "referee",
      display_name: DEMO_REFEREE.displayName,
      shop_id: null,
    },
    ...SEED_SHOPS.map((s) => ({
      username: s.slug,
      password_hash: hashPassword(DEMO_PASSWORD),
      role: "seller",
      display_name: s.ownerName,
      shop_id: shopId.get(s.slug),
    })),
  ];
  await check(db.from("accounts").insert(accountRows), "insert accounts");

  return { shops: shops.length, products: productRows.length, accounts: accountRows.length, embedded };
}

/** Photos sellers uploaded with "Add an item" go when their products do.
 *  Best effort: a leftover file costs nothing, a failed reset costs the demo. */
async function clearUploadedImages(db: SupabaseClient) {
  // Uploads live at <shop id>/<random>.jpg; listing the root returns only
  // the shop folders, so look inside each one.
  const bucket = db.storage.from(PRODUCT_IMAGE_BUCKET);
  const { data: folders, error } = await bucket.list("", { limit: 1000 });
  if (error || !folders?.length) return;
  for (const folder of folders) {
    const { data: files } = await bucket.list(folder.name, { limit: 1000 });
    if (files?.length) await bucket.remove(files.map((f) => `${folder.name}/${f.name}`));
  }
}

async function check<T>(
  query: PromiseLike<{ data: T; error: { message: string } | null }>,
  step: string,
): Promise<NonNullable<T>> {
  const { data, error } = await query;
  if (error) throw new Error(`${step} failed: ${error.message}`);
  return data as NonNullable<T>;
}
