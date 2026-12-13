import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBillSplit,
  formatBillSplitMessage,
} from "../src/services/billSplit.js";

test("calculateBillSplit splits taxes and coupons proportionally by cart %", () => {
  const split = calculateBillSplit({
    members: [
      { uid: "host", name: "Ramcharan", amount: 100, role: "creator" },
      { uid: "m1", name: "Rahul", amount: 150, role: "member" },
    ],
    totalTaxesAndFees: 25,
    totalCouponDiscount: 50,
    hostUid: "host",
    hostUpiId: "ram@okicici",
  });

  assert.equal(split.totalCart, 250);
  assert.equal(split.taxes, 25);
  assert.equal(split.discount, 50);
  assert.equal(split.grandTotal, 225);
  assert.equal(split.hostUpiId, "ram@okicici");

  const host = split.items.find((i) => i.uid === "host");
  const rahul = split.items.find((i) => i.uid === "m1");

  // Host: 40% -> 100 + 10 - 20 = 90
  // Rahul: 60% -> 150 + 15 - 30 = 135
  assert.equal(host.sharePercent, 40);
  assert.equal(host.finalPayable, 90);
  assert.equal(host.paid, true);
  assert.equal(rahul.sharePercent, 60);
  assert.equal(rahul.finalPayable, 135);
  assert.equal(rahul.paid, false);
  assert.equal(host.finalPayable + rahul.finalPayable, split.grandTotal);
});

test("calculateBillSplit reconciles rounding differences onto host share", () => {
  const split = calculateBillSplit({
    members: [
      { uid: "host", name: "Host", amount: 100, role: "creator" },
      { uid: "m1", name: "A", amount: 100, role: "member" },
      { uid: "m2", name: "B", amount: 100, role: "member" },
    ],
    totalTaxesAndFees: 10,
    totalCouponDiscount: 0,
    hostUid: "host",
  });

  const sumPayables = split.items.reduce((s, i) => s + i.finalPayable, 0);
  assert.equal(split.grandTotal, 310);
  assert.equal(sumPayables, split.grandTotal);
});

test("formatBillSplitMessage formats initial and updated bot messages", () => {
  const split = calculateBillSplit({
    members: [
      { uid: "host", name: "Ramcharan", amount: 100, role: "creator" },
      { uid: "m1", name: "Rahul", amount: 150, role: "member" },
    ],
    totalTaxesAndFees: 10,
    totalCouponDiscount: 20,
    hostUid: "host",
  });

  const initialMsg = formatBillSplitMessage(split, false);
  assert.match(initialMsg, /^Bill Split/);
  assert.match(initialMsg, /Ramcharan \(Host\): ₹/);
  assert.match(initialMsg, /Rahul → Pay Host ₹/);

  const updatedMsg = formatBillSplitMessage(split, true);
  assert.match(updatedMsg, /^Updated Bill Split/);
});
