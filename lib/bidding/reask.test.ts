import { test } from "node:test";
import assert from "node:assert/strict";
import { needsReask, type Asked } from "./reask";
import { priceBid } from "./price";

const N = (naira: number) => naira * 100; // naira -> kobo
const base: Asked = { item: "iPhone 12", details: "128GB", quantity: 1, budgetKobo: N(300_000) };

test("item, details or quantity changed: ask again", () => {
  assert.equal(needsReask(base, { ...base, item: "iPhone 13" }), true);
  assert.equal(needsReask(base, { ...base, details: "256GB" }), true);
  assert.equal(needsReask(base, { ...base, quantity: 2 }), true);
});

test("nothing that matters changed: keep the offers", () => {
  assert.equal(needsReask(base, { ...base }), false);
  assert.equal(needsReask(base, { ...base, item: " iPhone 12 ", details: "128GB " }), false);
  assert.equal(needsReask({ ...base, details: null }, { ...base, details: "" }), false);
});

test("budget lowered or added: ask again, agents may come down", () => {
  assert.equal(needsReask(base, { ...base, budgetKobo: N(250_000) }), true);
  assert.equal(needsReask({ ...base, budgetKobo: null }, base), true);
});

test("budget raised or removed: keep the offers", () => {
  assert.equal(needsReask(base, { ...base, budgetKobo: N(400_000) }), false);
  assert.equal(needsReask(base, { ...base, budgetKobo: null }), false);
});

// The reason raising keeps the offers: no price ever drops when the budget rises.
test("a higher budget never gives a lower price", () => {
  const shop = { listPriceKobo: N(420_000), floorPriceKobo: N(385_000), maxDiscountPct: 12, quantity: 1 };
  let last = 0;
  for (const budget of [N(200_000), N(380_000), N(390_000), N(400_000), N(410_000), N(500_000)]) {
    const price = priceBid({ ...shop, budgetKobo: budget }).totalKobo;
    assert.ok(price >= last, `budget ${budget}: ${price} < ${last}`);
    last = price;
  }
  assert.ok(priceBid({ ...shop, budgetKobo: null }).totalKobo >= last);
});
