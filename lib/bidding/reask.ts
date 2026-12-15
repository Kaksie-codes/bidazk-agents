// When editing a request makes the current offers stale. Plain module: the
// server action applies it and the edit form shows its effect before saving,
// so the two can never disagree.

export type Asked = {
  item: string;
  details: string | null;
  quantity: number;
  budgetKobo: number | null;
};

/**
 * True when shops must price the request again.
 *
 * - A different item, details or quantity: the offers are for something else.
 * - A lower budget, or a budget where there was none: agents may come down
 *   further to meet it, so asking again can only help the buyer.
 *
 * A higher budget (or removing it) keeps the offers. An agent's price never
 * goes down when the budget goes up: it is the halfway opening offer, brought
 * down towards the budget but never under the shop's lowest (see priceBid).
 * Asking again could only raise prices, so the buyer keeps what they have and
 * only the "fits your budget" flags change.
 */
export function needsReask(before: Asked, after: Asked): boolean {
  if (after.item.trim() !== before.item) return true;
  if ((after.details?.trim() || null) !== (before.details || null)) return true;
  if (after.quantity !== before.quantity) return true;

  const was = before.budgetKobo;
  const now = after.budgetKobo;
  if (now === was) return false;
  if (now === null) return false; // removed: like a budget with no limit
  if (was === null) return true; // added: agents may come down to meet it
  return now < was; // lowered: ask again; raised: keep the offers
}
