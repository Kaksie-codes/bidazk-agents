import type { Metadata } from "next";
import { requireBuyer } from "@/lib/auth/dal";
import { AccountBar } from "../account-bar";
import Link from "next/link";
import { AskPanel } from "./ask-panel";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Buy · Bidazk Agents" };

export default async function BuyerPage() {
  const buyer = await requireBuyer();
  const { data: recent } = await createAdminClient()
    .from("requests")
    .select("id, item, status, created_at, bids(count)")
    .eq("buyer_id", buyer.id)
    .order("created_at", { ascending: false })
    .limit(5)
    .returns<{ id: string; item: string; status: string; bids: { count: number }[] }[]>();
  return (
    <>
      <AccountBar name={buyer.displayName} detail="Buyer" />
      <main style={{ maxWidth: 960, margin: "0 auto", padding: "32px 20px" }}>
        <h1>What do you want to buy?</h1>
        <p style={{ color: "var(--text-secondary)", marginTop: 8 }}>
          Send a voice note, a photo or a message. Nearby shops will answer with offers.
        </p>
        <AskPanel />
        {recent && recent.length > 0 && (
          <section style={{ marginTop: 32 }}>
            <h2 style={{ fontSize: "1rem" }}>Your recent requests</h2>
            <ul style={{ listStyle: "none", marginTop: 8, display: "grid", gap: 6 }}>
              {recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/buyer/requests/${r.id}`} style={{ color: "var(--action-subtle-text)" }}>
                    {r.item}
                  </Link>{" "}
                  <span style={{ color: "var(--text-tertiary)", fontSize: "0.875rem" }}>
                    · {r.bids[0]?.count ?? 0} offers{r.status === "accepted" ? " · accepted" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
