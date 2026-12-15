import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentAccount } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { AccountBar } from "../account-bar";
import SectionLabel from "../section-label";
import SiteFooter from "../site-footer";
import { logout } from "../login/actions";
import { AskPanel } from "./ask-panel";
import { Intro } from "../motion";
import ui from "../app-ui.module.css";
import styles from "./buyer.module.css";

// AI calls (Gemini) can take 10-20 s when busy; allow up to 60 s on Vercel.
export const maxDuration = 60;

export const metadata: Metadata = { title: "Find a product · Bidazk" };

type Recent = { id: string; item: string; status: string; created_at: string; bids: { count: number }[] };

// Open to everyone: visitors become a guest buyer the moment they ask.
export default async function BuyerPage() {
  const account = await getCurrentAccount();

  let recent: Recent[] = [];
  if (account?.role === "buyer") {
    const { data } = await createAdminClient()
      .from("requests")
      .select("id, item, status, created_at, bids(count)")
      .eq("buyer_id", account.id)
      .order("created_at", { ascending: false })
      .limit(6)
      .returns<Recent[]>();
    recent = data ?? [];
  }

  return (
    <>
      <AccountBar
        name={account?.role === "buyer" ? account.displayName : account?.role === "seller" ? account.shop.name : undefined}
        detail={account?.role === "buyer" ? "Buyer" : account?.role === "seller" ? "Shop" : undefined}
      />
      <main className={ui.main}>
        <div className={`${ui.inner} ${ui.head} ${ui.headCenter}`}>
          <Intro>
            <SectionLabel icon="live">Live demo</SectionLabel>
          </Intro>
          <Intro delay={0.06}>
            <h1 className={ui.h1}>
              What do you <em>want to buy?</em>
            </h1>
          </Intro>
          <Intro delay={0.12}>
            <p className={ui.lede}>
              Type it, say it, or snap it. Shops near you that stock it answer with offers in seconds, and your money
              waits in escrow until the item arrives.
            </p>
          </Intro>
        </div>

        <div className={`${ui.inner} ${ui.section} ${styles.askSection}`}>
          {account?.role === "seller" ? (
            <div className={`${ui.card} ${styles.notice}`}>
              <p>
                You&apos;re logged in as <strong>{account.shop.name}</strong>. Log out to shop as a buyer.
              </p>
              <div className={styles.noticeActions}>
                <Link className={ui.btnGhost} href="/seller">
                  Back to your shop
                </Link>
                <form action={logout}>
                  <button className={ui.btnPrimary}>Log out</button>
                </form>
              </div>
            </div>
          ) : (
            <AskPanel />
          )}
        </div>

        {recent.length > 0 && (
          <section className={`${ui.inner} ${ui.section}`}>
            <div className={styles.recent}>
              <SectionLabel icon="list" tone="sky" block>
                Your requests
              </SectionLabel>
              <ul className={styles.recentList}>
                {recent.map((r) => {
                  const offers = r.bids[0]?.count ?? 0;
                  return (
                    <li key={r.id}>
                      <Link href={`/buyer/requests/${r.id}`} className={`${ui.card} ${styles.recentItem}`}>
                        <span className={styles.recentName}>{r.item}</span>
                        <span className={`${ui.chip} ${r.status === "accepted" ? ui.chipGreen : ""}`}>
                          {r.status === "accepted" ? "Offer accepted" : `${offers} ${offers === 1 ? "offer" : "offers"}`}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
