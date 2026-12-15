import type { Metadata } from "next";
import Link from "next/link";
import { requireSeller } from "@/lib/auth/dal";
import { naira } from "@/lib/bidding/price";
import type { Order } from "@/lib/escrow/orders";
import { explorer, isEscrowConfigured, stellarEnv } from "@/lib/stellar/config";
import { nairaBalanceKobo, walletAddress } from "@/lib/stellar/wallets";
import { createAdminClient } from "@/lib/supabase/admin";
import SectionLabel from "../../section-label";
import { DealSteps } from "../../escrow/escrow-ui";
import { OrderTimeline } from "../../escrow/order-timeline";
import { Icon } from "../icons";
import styles from "../seller.module.css";

export const metadata: Metadata = { title: "Orders · Your shop · Bidazk" };

// Stellar calls take a few seconds each; allow time on Vercel.
export const maxDuration = 60;

type OrderRow = Order & {
  bids: { products: { name: string; images: string[] } | null } | null;
  requests: { item: string } | null;
  accounts: { display_name: string } | null;
};

const OPEN = new Set(["paying", "funded", "delivered", "disputed"]);

export default async function OrdersPage() {
  const seller = await requireSeller();
  const configured = isEscrowConfigured();

  const { data } = await createAdminClient()
    .from("orders")
    .select("*, bids(products(name, images)), requests(item), accounts!orders_buyer_id_fkey(display_name)")
    .eq("shop_id", seller.shop.id)
    .neq("status", "paying")
    .order("created_at", { ascending: false })
    .returns<OrderRow[]>();
  const orders = data ?? [];

  const address = configured ? await walletAddress({ shopId: seller.shop.id }) : null;
  const balance = address ? await nairaBalanceKobo(address).catch(() => 0) : 0;
  const open = orders.filter((o) => OPEN.has(o.status));
  const held = open.reduce((sum, o) => sum + o.amount_kobo, 0);
  const toDeliver = orders.filter((o) => o.status === "funded").length;

  return (
    <div className={styles.page}>
      <div className={styles.headText}>
        <SectionLabel icon="chain" tone="sand">
          Orders
        </SectionLabel>
        <h1 className={styles.title}>
          Paid orders, <em>money in escrow</em>
        </h1>
        <p className={styles.lede}>
          When a buyer accepts your agent&apos;s offer, they pay into a Stellar smart contract. Deliver, mark it delivered,
          and the money comes to your wallet once they confirm or the check window ends.
        </p>
      </div>

      <section className={styles.orderStats} aria-label="Your escrow money">
        <div className={styles.orderStat}>
          <span>In your wallet</span>
          <strong>{naira(balance)}</strong>
          {address ? (
            <a href={explorer.account(address)} target="_blank" rel="noreferrer">
              View wallet on Stellar ↗
            </a>
          ) : (
            <small>Opens with your first paid order</small>
          )}
        </div>
        <div className={styles.orderStat}>
          <span>Held in escrow</span>
          <strong>{naira(held)}</strong>
          <small>
            {open.length} open {open.length === 1 ? "order" : "orders"}
          </small>
        </div>
        <div className={styles.orderStat}>
          <span>To deliver</span>
          <strong>{toDeliver}</strong>
          <small>Mark each one delivered when it&apos;s handed over</small>
        </div>
      </section>

      {orders.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>
            <Icon name="cash" />
          </span>
          <strong>No paid orders yet.</strong>
          When a buyer accepts one of your agent&apos;s offers and pays, the order shows here.{" "}
          <Link className={styles.link} href="/seller/agent">
            See your agent&apos;s offers →
          </Link>
        </div>
      ) : (
        <ul className={styles.orders}>
          {orders.map((o) => (
            <li key={o.id} className={styles.panel}>
              <div className={styles.orderHead}>
                {o.bids?.products?.images?.[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className={styles.orderThumb} src={o.bids.products.images[0]} alt="" />
                )}
                <div className={styles.orderText}>
                  <strong>{o.bids?.products?.name ?? "Item"}</strong>
                  <span>
                    For {o.accounts?.display_name ?? "a buyer"} · asked for “{o.requests?.item}”
                  </span>
                </div>
                <strong className={styles.orderAmount}>{naira(o.amount_kobo)}</strong>
              </div>
              <DealSteps
                orderId={o.id}
                side="shop"
                status={o.status}
                amountKobo={o.amount_kobo}
                buyerRefundKobo={o.buyer_refund_kobo}
                deliveryDeadline={o.delivery_deadline}
                inspectionEnds={o.inspection_ends}
                other={o.accounts?.display_name ?? "the buyer"}
              />
              <OrderTimeline events={o.events} contractId={configured ? stellarEnv().escrowContractId : undefined} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
