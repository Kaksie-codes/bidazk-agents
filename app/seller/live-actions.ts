"use server";

import { requireSeller } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Pulse, PulseBid } from "@/lib/seller/pulse-diff";

/**
 * A small snapshot of what can change on a shop's pages without the shop
 * doing anything: its agent's offers (new, countered, accepted, declined) and
 * its orders (paid, confirmed, disputed). The dashboard polls this every few
 * seconds and re-renders only when it differs, so an open tab stays current
 * without reloading whole pages on a timer.
 *
 * Only this shop's rows, and nothing the pages don't already show it.
 */
export async function sellerPulse(): Promise<Pulse> {
  const seller = await requireSeller();
  const db = createAdminClient();
  const [bids, orders] = await Promise.all([
    db
      .from("bids")
      .select("id, status, reasoning, requests(item)")
      .eq("shop_id", seller.shop.id)
      .order("created_at", { ascending: false })
      .limit(50)
      .returns<
        {
          id: string;
          status: PulseBid["status"];
          reasoning: { total_kobo: number; source?: "store"; counter?: { asked_kobo: number } };
          requests: { item: string };
        }[]
      >(),
    db
      .from("orders")
      .select("id, status, amount_kobo, requests(item)")
      .eq("shop_id", seller.shop.id)
      .order("created_at", { ascending: false })
      .limit(50)
      .returns<{ id: string; status: string; amount_kobo: number; requests: { item: string } }[]>(),
  ]);
  return {
    bids: (bids.data ?? []).map((b) => ({
      id: b.id,
      item: b.requests.item,
      status: b.status,
      totalKobo: b.reasoning.total_kobo,
      counterKobo: b.reasoning.counter?.asked_kobo ?? null,
      fromStore: b.reasoning.source === "store",
    })),
    orders: (orders.data ?? []).map((o) => ({
      id: o.id,
      item: o.requests.item,
      status: o.status,
      amountKobo: Number(o.amount_kobo),
    })),
  };
}
