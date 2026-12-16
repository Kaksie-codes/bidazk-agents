// The agent's price rules. Plain, deterministic code: no AI decides a price.
// "The AI proposes, rules approve": AI finds and describes the match; these
// rules set the number, and the database rejects anything below the floor.
//
// All amounts are kobo (integers). One naira = 100 kobo.

export type PriceInput = {
  listPriceKobo: number; // the shop's normal price, per unit
  floorPriceKobo: number; // the lowest the merchant accepts, per unit
  maxDiscountPct: number; // shop setting: most the agent may knock off list price
  budgetKobo: number | null; // buyer's total budget, if they gave one
  quantity: number;
};

export type PriceStep = { rule: string; detail: string };

export type PriceResult = {
  unitPriceKobo: number;
  totalKobo: number;
  withinBudget: boolean | null; // null when the buyer gave no budget
  steps: PriceStep[];
};

const ROUND_TO_KOBO = 500 * 100; // prices end in a round ₦500

export const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;

/** The lowest an agent may go: the floor, or the max-discount cap, whichever is higher. */
export function lowestAllowedKobo(listKobo: number, floorKobo: number, maxDiscountPct: number): number {
  return Math.max(floorKobo, Math.ceil(listKobo * (1 - clampPct(maxDiscountPct) / 100)));
}

export function priceBid(input: PriceInput): PriceResult {
  const { listPriceKobo: list, floorPriceKobo: floor, maxDiscountPct, budgetKobo, quantity } = input;
  if (!(quantity >= 1) || !(floor > 0) || floor > list) throw new Error("invalid price input");

  const steps: PriceStep[] = [];

  // 1. The lowest the agent may go: the floor, or the discount cap, whichever is higher.
  const lowest = lowestAllowedKobo(list, floor, maxDiscountPct);
  steps.push({
    rule: "Lowest allowed",
    detail:
      lowest === floor
        ? `Floor price ${naira(floor)} (the shop's max discount of ${maxDiscountPct}% would allow lower)`
        : `${maxDiscountPct}% max discount from ${naira(list)} = ${naira(lowest)} (above the floor of ${naira(floor)})`,
  });

  // 2. Opening offer: the shop's own list price. The gap between list and
  //    lowest is the shop's room to bargain; the agent only gives it away when
  //    the buyer's budget needs it, or when the buyer counters (counter.ts).
  let unit = list;
  steps.push({ rule: "Opening offer", detail: `Your list price, ${naira(list)} each` });

  // 3. Come down only as far as the buyer's budget needs, never under the lowest allowed.
  let withinBudget: boolean | null = null;
  if (budgetKobo !== null) {
    const budgetPerUnit = Math.floor(budgetKobo / quantity);
    if (unit * quantity <= budgetKobo) {
      withinBudget = true;
      steps.push({ rule: "Budget", detail: `Your list price fits the buyer's budget of ${naira(budgetKobo)}: no discount needed` });
    } else if (budgetPerUnit >= lowest) {
      unit = roundDownWithin(budgetPerUnit, lowest, list);
      withinBudget = true;
      steps.push({ rule: "Budget", detail: `Came down to fit the buyer's budget of ${naira(budgetKobo)}: ${naira(unit)} each` });
    } else {
      unit = lowest;
      withinBudget = false;
      steps.push({
        rule: "Budget",
        detail: `Budget of ${naira(budgetKobo)} is below what the shop allows; offering the lowest allowed, ${naira(lowest)} each`,
      });
    }
  }

  const total = unit * quantity;
  if (quantity > 1) steps.push({ rule: "Quantity", detail: `${quantity} × ${naira(unit)} = ${naira(total)}` });

  // Safety net: these rules must never produce a price under the floor.
  if (unit < floor) throw new Error("price rules produced a price below the floor");

  return { unitPriceKobo: unit, totalKobo: total, withinBudget, steps };
}

function clampPct(p: number): number {
  return Math.min(100, Math.max(0, Number.isFinite(p) ? p : 0));
}

/** Round down to a round ₦500, but stay within [min, max]. */
function roundDownWithin(kobo: number, min: number, max: number): number {
  const rounded = Math.floor(kobo / ROUND_TO_KOBO) * ROUND_TO_KOBO;
  return Math.min(max, Math.max(min, rounded));
}
