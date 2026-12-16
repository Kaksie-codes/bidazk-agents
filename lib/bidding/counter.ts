// How a shop's agent answers a buyer's counter-offer. Plain, deterministic
// rules like priceBid: no AI decides a price, and the database's floor check
// still applies to whatever comes out.
//
// The agent opens at the shop's list price (or lower, if the buyer's budget
// needs it), which keeps room above the lowest the shop allows. A counter can
// claim that room, never more. One counter per offer.

import { naira } from "./price";

export type CounterInput = {
  /** The offer's current total, what the buyer was asked to pay. */
  offeredTotalKobo: number;
  /** The lowest total the shop allows for this quantity (lowestAllowedKobo × quantity). */
  lowestTotalKobo: number;
  /** What the buyer proposes to pay in total. */
  counterTotalKobo: number;
  quantity: number;
};

export type CounterOutcome = "agreed" | "best" | "declined";

export type CounterResult = {
  outcome: CounterOutcome;
  /** The offer's new total (unchanged when declined). */
  totalKobo: number;
  /** Per unit, what the bid row stores and the database checks against the floor. */
  unitPriceKobo: number;
  /** For the price steps the shop sees. */
  detail: string;
};

/** A counter this far under the lowest still gets the shop's best price. Lower
 *  than that is a lowball: the offer stands, so lowballing never pays. */
export const MEET_WITHIN = 0.1;

export class CounterError extends Error {}

export function answerCounter(input: CounterInput): CounterResult {
  const { offeredTotalKobo: offered, lowestTotalKobo: lowest, counterTotalKobo: counter, quantity } = input;
  if (!(quantity >= 1) || !(lowest > 0) || !(offered >= lowest)) throw new Error("invalid counter input");
  if (!Number.isFinite(counter) || counter <= 0) throw new CounterError("Enter the price you'd like to pay.");
  if (counter >= offered) throw new CounterError("That's not lower than the offer. You can accept it as it is.");

  // Per unit, rounded up to the kobo so the total never falls under what was agreed.
  const unitFor = (total: number) => Math.ceil(total / quantity);

  // 1. At or above the lowest the shop allows: agreed, at the buyer's price.
  if (counter >= lowest) {
    const unit = unitFor(counter);
    return {
      outcome: "agreed",
      totalKobo: unit * quantity,
      unitPriceKobo: unit,
      detail: `Buyer countered ${naira(counter)}, within your limits: agreed`,
    };
  }

  // 2. A little under: meet them at the lowest, the shop's best price.
  if (counter >= lowest * (1 - MEET_WITHIN)) {
    const unit = unitFor(lowest);
    return {
      outcome: "best",
      totalKobo: unit * quantity,
      unitPriceKobo: unit,
      detail: `Buyer countered ${naira(counter)}, below your limits: offered your lowest, ${naira(unit * quantity)}`,
    };
  }

  // 3. Far under: decline, the offer stands.
  return {
    outcome: "declined",
    totalKobo: offered,
    unitPriceKobo: unitFor(offered),
    detail: `Buyer countered ${naira(counter)}, far below your limits: declined, offer stays at ${naira(offered)}`,
  };
}

/** What the agent says back, in the shop's voice. */
export function counterReply(outcome: CounterOutcome, totalKobo: number, counterKobo: number, alreadyLowest: boolean): string {
  switch (outcome) {
    case "agreed":
      return `Deal. ${naira(totalKobo)} works for us. Accept the offer and it's yours.`;
    case "best":
      return alreadyLowest
        ? `I can't do ${naira(counterKobo)}, sorry. ${naira(totalKobo)} is already our best price.`
        : `I can't go as low as ${naira(counterKobo)}, but I can do ${naira(totalKobo)}. That's our best price.`;
    case "declined":
      return `Sorry, ${naira(counterKobo)} is too far below what we can do. Our offer of ${naira(totalKobo)} stands.`;
  }
}
