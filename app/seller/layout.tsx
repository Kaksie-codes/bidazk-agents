import type { ReactNode } from "react";
import Link from "next/link";
import { requireSeller } from "@/lib/auth/dal";
import { getShop } from "./data";
import Logo from "../logo";
import { ProfileMenu } from "./profile-menu";
import { SellerNav } from "./seller-nav";
import { SellerLive } from "./live-updates";
import styles from "./dashboard.module.css";

/* The shop dashboard: a quiet header (logo and the profile menu) and a
   sidebar of tabs. Each tab is its own route, so the layout and sidebar
   stay put while only the page beside them changes. */
export default async function SellerLayout({ children }: { children: ReactNode }) {
  const seller = await requireSeller();
  const shop = await getShop(seller.shop.id);
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href="/seller" aria-label="Your shop dashboard">
          <Logo size={28} />
        </Link>
        <ProfileMenu name={seller.displayName} shop={seller.shop.name} market={seller.shop.market} />
      </header>
      <div className={styles.body}>
        <aside className={styles.sidebar}>
          <div className={styles.shopCard}>
            <span className={styles.shopInitial} aria-hidden="true">
              {seller.shop.name.charAt(0)}
            </span>
            <span className={styles.shopText}>
              <strong>{seller.shop.name}</strong>
              <small>{seller.shop.market}</small>
            </span>
          </div>
          <SellerNav />
          <Link className={styles.agentCard} href="/seller/agent">
            <span className={styles.agentTop}>
              <span className={`${styles.agentDot} ${shop.agentEnabled ? "" : styles.agentDotOff}`} />
              {shop.agentEnabled ? "Agent is on" : "Agent is paused"}
            </span>
            <small>
              {shop.agentEnabled
                ? `Answering buyers with up to ${shop.maxDiscountPct}% off, never below your floors.`
                : "Switch it on to answer buyers while you're busy."}
            </small>
          </Link>
        </aside>
        <main className={styles.main}>
          <SellerLive>{children}</SellerLive>
        </main>
      </div>
    </div>
  );
}
