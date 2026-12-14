import type { Metadata } from "next";
import { requireBuyer } from "@/lib/auth/dal";
import { AccountBar } from "../account-bar";
import { AskPanel } from "./ask-panel";

export const metadata: Metadata = { title: "Buy · Bidazk Agents" };

export default async function BuyerPage() {
  const buyer = await requireBuyer();
  return (
    <>
      <AccountBar name={buyer.displayName} detail="Buyer" />
      <main style={{ maxWidth: 960, margin: "0 auto", padding: "32px 20px" }}>
        <h1>What do you want to buy?</h1>
        <p style={{ color: "var(--text-secondary)", marginTop: 8 }}>
          Send a voice note, a photo or a message. Nearby shops will answer with offers.
        </p>
        <AskPanel />
      </main>
    </>
  );
}
