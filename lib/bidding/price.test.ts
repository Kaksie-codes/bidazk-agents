import { test } from "node:test";
import assert from "node:assert/strict";
import { priceBid } from "./price";

const N = (naira: number) => naira * 100; // naira -> kobo

// iPhone 12 at Etim Phones: list ₦420,000, floor ₦385,000, max discount 12%.
const iphone = { listPriceKobo: N(420_000), floorPriceKobo: N(385_000), maxDiscountPct: 12 };

test("no budget: offers the list price, no discount given away", () => {
  const r = priceBid({ ...iphone, budgetKobo: null, quantity: 1 });
  assert.equal(r.unitPriceKobo, N(420_000));
  assert.equal(r.withinBudget, null);
});

test("budget above the list price: offers the list price", () => {
  const r = priceBid({ ...iphone, budgetKobo: N(450_000), quantity: 1 });
  assert.equal(r.unitPriceKobo, N(420_000));
  assert.equal(r.withinBudget, true);
});

test("budget exactly the list price: offers the list price", () => {
  const r = priceBid({ ...iphone, budgetKobo: N(420_000), quantity: 1 });
  assert.equal(r.unitPriceKobo, N(420_000));
  assert.equal(r.withinBudget, true);
});

test("budget between floor and list price: meets the budget exactly", () => {
  const r = priceBid({ ...iphone, budgetKobo: N(400_000), quantity: 1 });
  assert.equal(r.unitPriceKobo, N(400_000));
  assert.equal(r.withinBudget, true);
});

test("budget below the floor: never goes under the floor, flags over budget", () => {
  const r = priceBid({ ...iphone, budgetKobo: N(300_000), quantity: 1 });
  assert.equal(r.unitPriceKobo, N(385_000));
  assert.equal(r.withinBudget, false);
});

test("max discount cap above the floor wins", () => {
  // 5% cap on ₦420,000 = ₦399,000, which is above the ₦385,000 floor.
  const r = priceBid({ ...iphone, maxDiscountPct: 5, budgetKobo: N(300_000), quantity: 1 });
  assert.equal(r.unitPriceKobo, N(399_000));
});

test("quantity: budget is shared across units", () => {
  // Two freezers, list ₦410,000, floor ₦380,000, budget ₦790,000 (under 2 × list) => ₦395,000 each.
  const r = priceBid({ listPriceKobo: N(410_000), floorPriceKobo: N(380_000), maxDiscountPct: 10, budgetKobo: N(790_000), quantity: 2 });
  assert.equal(r.unitPriceKobo, N(395_000));
  assert.equal(r.totalKobo, N(790_000));
  assert.equal(r.withinBudget, true);
});

test("never below the floor, across many random inputs", () => {
  for (let i = 0; i < 5_000; i++) {
    const list = N(1_000 + Math.floor(Math.random() * 2_000_000));
    const floor = Math.max(100, Math.floor(list * Math.random()));
    const r = priceBid({
      listPriceKobo: list,
      floorPriceKobo: floor,
      maxDiscountPct: Math.random() * 120 - 10, // includes out-of-range values
      budgetKobo: Math.random() < 0.3 ? null : Math.floor(Math.random() * list * 3),
      quantity: 1 + Math.floor(Math.random() * 5),
    });
    assert.ok(r.unitPriceKobo >= floor, `unit ${r.unitPriceKobo} < floor ${floor}`);
    assert.ok(r.unitPriceKobo <= list, `unit ${r.unitPriceKobo} > list ${list}`);
  }
});

test("rejects a floor above the list price", () => {
  assert.throws(() => priceBid({ listPriceKobo: N(100), floorPriceKobo: N(200), maxDiscountPct: 10, budgetKobo: null, quantity: 1 }));
});
