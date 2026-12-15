import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Spec } from "@/lib/catalog";

export type ShopBid = {
  id: string;
  price_kobo: number;
  status: "offered" | "accepted" | "declined";
  message: string;
  match_reason: string;
  created_at: string;
  reasoning: {
    total_kobo: number;
    quantity: number;
    within_budget: boolean | null;
    steps: { rule: string; detail: string }[];
    /** "store" when a customer ordered from the store link; absent for the agent's own offers. */
    source?: "store";
    /** Set once the buyer countered; total_kobo above is then the price after it. */
    counter?: { asked_kobo: number; before_kobo: number; outcome: "agreed" | "best" | "declined"; total_kobo: number; reply: string };
  };
  products: { id: string; name: string; images: string[] };
  requests: { item: string; details: string | null; budget_kobo: number | null; area: string | null };
};

/** The offers this shop's agent made, newest first. Always scoped to one shop. */
export async function getShopBids(shopId: string, limit = 50) {
  const { data } = await createAdminClient()
    .from("bids")
    .select(
      "id, price_kobo, status, message, match_reason, created_at, reasoning, products(id, name, images), requests(item, details, budget_kobo, area)",
    )
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<ShopBid[]>();
  return data ?? [];
}

export type ShopProduct = {
  id: string;
  name: string;
  category: string;
  condition: "new" | "fairly_used";
  price_kobo: number;
  floor_price_kobo: number;
  stock_qty: number;
  description: string;
  images: string[];
  specs: Spec[];
};

const PRODUCT_COLUMNS = "id, name, description, category, condition, price_kobo, floor_price_kobo, stock_qty, images, specs";

export async function getShopProducts(shopId: string) {
  const { data } = await createAdminClient()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("shop_id", shopId)
    .order("category")
    .order("name")
    .returns<ShopProduct[]>();
  return data ?? [];
}

/** One of this shop's products, or null if it isn't theirs. */
export async function getShopProduct(shopId: string, productId: string) {
  const { data } = await createAdminClient()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("id", productId)
    .eq("shop_id", shopId)
    .maybeSingle<ShopProduct>();
  return data;
}

export async function getShop(shopId: string) {
  const { data } = await createAdminClient()
    .from("shops")
    .select("slug, name, agent_enabled, max_discount_pct")
    .eq("id", shopId)
    .single<{ slug: string; name: string; agent_enabled: boolean; max_discount_pct: number }>();
  return {
    slug: data?.slug ?? "",
    name: data?.name ?? "",
    agentEnabled: data?.agent_enabled ?? false,
    maxDiscountPct: Number(data?.max_discount_pct ?? 0),
  };
}
