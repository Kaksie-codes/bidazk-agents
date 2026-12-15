import type { Metadata } from "next";
import { requireReferee } from "@/lib/auth/dal";
import { naira } from "@/lib/bidding/price";
import type { Order } from "@/lib/escrow/orders";
import { stellarEnv } from "@/lib/stellar/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { AccountBar } from "../account-bar";
import SectionLabel from "../section-label";
import SiteFooter from "../site-footer";
import { OrderTimeline } from "../escrow/order-timeline";
import { ResolveForm } from "./resolve-form";
import ui from "../app-ui.module.css";
import styles from "./referee.module.css";

export const metadata: Metadata = { title: "Referee · Bidazk" };
export const maxDuration = 60;

type Row = Order & {
  bids: { products: { name: string; images: string[] } | null } | null;
  shops: { name: string } | null;
  accounts: { display_name: string } | null;
};

const STATUS: Record<string, string> = {
  funded: "Paid, awaiting delivery",
  delivered: "Delivered, buyer checking",
  disputed: "Disputed",
  released: "Paid to shop",
  refunded: "Refunded",
  cancelled: "Cancelled",
  resolved: "Settled by referee",
};

// The Bidazk referee settles disputed orders. The contract only lets the
// referee act on disputed deals, and only split them between that deal's
// buyer and shop: the referee can't take the money or send it elsewhere.
export default async function RefereePage() {
  const me = await requireReferee();
  const { data } = await createAdminClient()
    .from("orders")
    .select("*, bids(products(name, images)), shops(name), accounts!orders_buyer_id_fkey(display_name)")
    .neq("status", "paying")
    .order("updated_at", { ascending: false })
    .limit(40)
    .returns<Row[]>();
  const orders = data ?? [];
  const disputed = orders.filter((o) => o.status === "disputed");
  const others = orders.filter((o) => o.status !== "disputed");
  const contractId = stellarEnv().escrowContractId;

  return (
    <>
      <AccountBar name={me.displayName} detail="Referee" />
      <main className={ui.main}>
        <div className={`${ui.inner} ${ui.narrow} ${ui.head}`}>
          <SectionLabel icon="alert" tone="sand">
            Referee
          </SectionLabel>
          <h1 className={ui.h1}>
            Settle <em>disputes</em>
          </h1>
          <p className={ui.lede}>
            When a buyer reports a problem, the money stays locked in the escrow contract until you split it. The contract
            only lets you send it to that order&apos;s buyer and shop, nowhere else.
          </p>
        </div>

        <section className={`${ui.inner} ${ui.narrow} ${ui.section}`}>
          <div className={ui.sectionHead}>
            <SectionLabel icon="alert" tone="sand">
              {disputed.length ? `${disputed.length} waiting for you` : "No disputes"}
            </SectionLabel>
          </div>
          {disputed.length === 0 && <p className={ui.muted}>Nothing to settle. Disputed orders appear here.</p>}
          <ul className={styles.list}>
            {disputed.map((o) => (
              <li key={o.id} className={`${ui.card} ${styles.case}`}>
                <div className={styles.caseHead}>
                  {o.bids?.products?.images?.[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className={styles.thumb} src={o.bids.products.images[0]} alt="" />
                  )}
                  <div className={styles.caseText}>
                    <strong>{o.bids?.products?.name}</strong>
                    <span>
                      {o.accounts?.display_name} bought from {o.shops?.name}
                    </span>
                  </div>
                  <strong className={styles.amount}>{naira(o.amount_kobo)}</strong>
                </div>
                <ResolveForm orderId={o.id} amountKobo={o.amount_kobo} />
                <OrderTimeline events={o.events} contractId={contractId} />
              </li>
            ))}
          </ul>
        </section>

        <section className={`${ui.inner} ${ui.narrow} ${ui.section}`}>
          <div className={ui.sectionHead}>
            <SectionLabel icon="chain">All recent orders</SectionLabel>
          </div>
          <ul className={styles.table}>
            {others.map((o) => (
              <li key={o.id}>
                <span className={styles.rowName}>{o.bids?.products?.name}</span>
                <span className={ui.muted}>
                  {o.accounts?.display_name} → {o.shops?.name}
                </span>
                <span className={styles.money}>{naira(o.amount_kobo)}</span>
                <span className={ui.chip}>{STATUS[o.status] ?? o.status}</span>
              </li>
            ))}
            {others.length === 0 && <li className={ui.muted}>No orders yet.</li>}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
