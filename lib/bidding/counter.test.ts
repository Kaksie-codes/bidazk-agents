import { test } from "node:test";
import assert from "node:assert/strict";
import { CounterError, answerCounter } from "./counter";

const N = (naira: number) => naira * 100; // naira -> kobo
// An offer of ₦402,500 from a shop whose lowest is ₦385,000.
const offer = { offeredTotalKobo: N(402_500), lowestTotalKobo: N(385_000), quantity: 1 };

test("at or above the lowest: agreed at the buyer's price", () => {
  const r = answerCounter({ ...offer, counterTotalKobo: N(390_000) });
  assert.equal(r.outcome, "agreed");
  assert.equal(r.totalKobo, N(390_000));
  const exact = answerCounter({ ...offer, counterTotalKobo: N(385_000) });
  assert.equal(exact.outcome, "agreed");
  assert.equal(exact.totalKobo, N(385_000));
});

test("a little under the lowest: met at the lowest", () => {
  const r = answerCounter({ ...offer, counterTotalKobo: N(350_000) }); // within 10%
  assert.equal(r.outcome, "best");
  assert.equal(r.totalKobo, N(385_000));
});

test("far under: declined, the offer stands", () => {
  const r = answerCounter({ ...offer, counterTotalKobo: N(300_000) });
  assert.equal(r.outcome, "declined");
  assert.equal(r.totalKobo, N(402_500));
});

test("never below the lowest, whatever the counter", () => {
  for (const c of [1, N(100_000), N(346_500), N(384_999), N(385_000), N(399_000)]) {
    const r = answerCounter({ ...offer, counterTotalKobo: c });
    assert.ok(r.totalKobo >= N(385_000), `counter ${c} gave ${r.totalKobo}`);
  }
});

test("a counter at or above the offer is refused", () => {
  assert.throws(() => answerCounter({ ...offer, counterTotalKobo: N(402_500) }), CounterError);
  assert.throws(() => answerCounter({ ...offer, counterTotalKobo: 0 }), CounterError);
});

test("quantities: the per-unit price rounds up, so the total never drops under the deal", () => {
  const r = answerCounter({ offeredTotalKobo: N(30_000), lowestTotalKobo: N(27_000), counterTotalKobo: N(28_000) + 1, quantity: 3 });
  assert.equal(r.outcome, "agreed");
  assert.ok(r.unitPriceKobo * 3 >= N(28_000) + 1);
  assert.equal(r.totalKobo, r.unitPriceKobo * 3);
});
