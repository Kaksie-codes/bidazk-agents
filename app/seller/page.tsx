import type { Metadata } from "next";
import { requireSeller } from "@/lib/auth/dal";
import { AccountBar } from "../account-bar";

export const metadata: Metadata = { title: "Shop · Bidazk Agents" };

export default async function SellerPage() {
  const seller = await requireSeller();
  return (
    <>
      <AccountBar name={seller.shop.name} detail={`${seller.displayName} · ${seller.shop.market}`} />
      <main style={{ maxWidth: 960, margin: "0 auto", padding: "32px 20px" }}>
        <h1>{seller.shop.name}</h1>
        <p style={{ color: "var(--text-secondary)", marginTop: 8 }}>
          Your stock, agent settings and the bids your agent made are coming in a later batch.
        </p>
      </main>
    </>
  );
}
