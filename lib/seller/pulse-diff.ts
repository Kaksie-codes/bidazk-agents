// What changed for a shop between two polls of its dashboard, in words the
// shop understands. Plain and pure, so it can be tested without a browser.

import { naira } from "../bidding/price";

export type PulseBid = {
  id: string;
  item: string;
  status: "offered" | "accepted" | "declined";
  totalKobo: number;
  counterKobo: number | null;
  fromStore: boolean;
};

export type PulseOrder = { id: string; item: string; status: string; amountKobo: number };

export type Pulse = { bids: PulseBid[]; orders: PulseOrder[] };

export type PulseEvent = {
  /** The bid it concerns (offers are highlighted by bid id), or the order id. */
  id: string;
  text: string;
  href: string;
  /** Good news (a sale, a payment) or something to act on. */
  tone: "good" | "info" | "warn";
};

/** One string per row, so "did anything change" is a string compare. */
export function pulseKey(p: Pulse): string {
  return [
    ...p.bids.map((b) => `b:${b.id}:${b.status}:${b.totalKobo}:${b.counterKobo ?? ""}`),
    ...p.orders.map((o) => `o:${o.id}:${o.status}`),
  ].join("|");
}

const ORDER_NEWS: Record<string, { tone: PulseEvent["tone"]; says: (o: PulseOrder) => string }> = {
  funded: { tone: "good", says: (o) => `Buyer paid ${naira(o.amountKobo)} into escrow for ${o.item}. Deliver it.` },
  released: { tone: "good", says: (o) => `Buyer confirmed ${o.item}. ${naira(o.amountKobo)} is yours.` },
  disputed: { tone: "warn", says: (o) => `Buyer reported a problem with ${o.item}. The referee will decide.` },
  resolved: { tone: "info", says: (o) => `The referee settled the order for ${o.item}.` },
  refunded: { tone: "warn", says: (o) => `The order for ${o.item} was refunded to the buyer.` },
  cancelled: { tone: "warn", says: (o) => `The order for ${o.item} was cancelled and refunded.` },
};

export function diffPulse(before: Pulse, after: Pulse): PulseEvent[] {
  const events: PulseEvent[] = [];
  const oldBids = new Map(before.bids.map((b) => [b.id, b]));
  for (const b of after.bids) {
    const was = oldBids.get(b.id);
    if (!was) {
      if (b.fromStore) events.push({ id: b.id, text: `New order from your store link: ${b.item}.`, href: "/seller/orders", tone: "good" });
      else if (b.status === "offered")
        events.push({ id: b.id, text: `Your agent offered ${naira(b.totalKobo)} for ${b.item}.`, href: "/seller/agent", tone: "info" });
      continue;
    }
    if (b.counterKobo !== null && was.counterKobo === null)
      events.push({
        id: b.id,
        text: `A buyer countered ${naira(b.counterKobo)} for ${b.item}. Your agent answered: ${naira(b.totalKobo)}.`,
        href: "/seller/agent",
        tone: "info",
      });
    if (b.status === "accepted" && was.status !== "accepted")
      events.push({ id: b.id, text: `A buyer accepted your offer for ${b.item}: ${naira(b.totalKobo)}.`, href: "/seller/agent", tone: "good" });
  }

  const oldOrders = new Map(before.orders.map((o) => [o.id, o]));
  for (const o of after.orders) {
    const was = oldOrders.get(o.id);
    if (was?.status === o.status) continue;
    const news = ORDER_NEWS[o.status];
    if (news) events.push({ id: o.id, text: news.says(o), href: "/seller/orders", tone: news.tone });
  }
  return events;
}
