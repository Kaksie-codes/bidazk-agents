import { test } from "node:test";
import assert from "node:assert/strict";
import { diffPulse, pulseKey, type Pulse, type PulseBid } from "./pulse-diff";

const bid = (over: Partial<PulseBid> = {}): PulseBid => ({
  id: "b1",
  item: "iPhone 12",
  status: "offered",
  totalKobo: 37_500_000,
  counterKobo: null,
  fromStore: false,
  ...over,
});
const pulse = (bids: PulseBid[], orders: Pulse["orders"] = []): Pulse => ({ bids, orders });

test("nothing changed: same key, no events", () => {
  const p = pulse([bid()]);
  assert.equal(pulseKey(p), pulseKey(pulse([bid()])));
  assert.deepEqual(diffPulse(p, p), []);
});

test("a counter is news, with the agent's answer", () => {
  const ev = diffPulse(pulse([bid()]), pulse([bid({ counterKobo: 36_000_000, totalKobo: 36_000_000 })]));
  assert.equal(ev.length, 1);
  assert.match(ev[0].text, /countered ₦360,000.*answered: ₦360,000/);
  assert.equal(ev[0].id, "b1");
});

test("an accepted offer is good news", () => {
  const ev = diffPulse(pulse([bid()]), pulse([bid({ status: "accepted" })]));
  assert.equal(ev[0].tone, "good");
  assert.match(ev[0].text, /accepted your offer/);
});

test("declined offers change the key but raise no toast", () => {
  const before = pulse([bid()]);
  const after = pulse([bid({ status: "declined" })]);
  assert.notEqual(pulseKey(before), pulseKey(after));
  assert.deepEqual(diffPulse(before, after), []);
});

test("new offers and store orders", () => {
  const ev = diffPulse(pulse([]), pulse([bid(), bid({ id: "b2", status: "accepted", fromStore: true })]));
  assert.match(ev[0].text, /Your agent offered/);
  assert.match(ev[1].text, /store link/);
});

test("an order being paid", () => {
  const order = { id: "o1", item: "iPhone 12", status: "paying", amountKobo: 36_000_000 };
  const ev = diffPulse(pulse([], [order]), pulse([], [{ ...order, status: "funded" }]));
  assert.match(ev[0].text, /paid ₦360,000 into escrow/);
});
