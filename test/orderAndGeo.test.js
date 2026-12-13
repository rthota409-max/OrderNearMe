import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVE_GROUP_DURATION_MS,
  canFormGroup,
  MAX_DISTANCE_METERS,
  PLATFORM_IDS,
  isGroupActive,
  isOrderActive,
  isPastGroupHistory,
} from "../src/constants/platforms.js";
import { haversineMeters, isWithinRadius } from "../src/services/geo.js";
import {
  validateJoinInput,
  validateOrderInput,
} from "../src/services/orderValidation.js";

test("platforms only allow Blinkit, Instamart, and Zepto", () => {
  assert.deepEqual(PLATFORM_IDS, ["blinkit", "instamart", "zepto"]);
  assert.equal(MAX_DISTANCE_METERS, 150);
});

test("haversineMeters and isWithinRadius enforce 150m limit", () => {
  const origin = { lat: 12.9716, lng: 77.5946 };
  const closeOrder = { lat: 12.972, lng: 77.5946 }; // ~44m north
  const farOrder = { lat: 12.975, lng: 77.5946 }; // ~378m north

  assert.ok(haversineMeters(origin.lat, origin.lng, closeOrder.lat, closeOrder.lng) < 150);
  assert.equal(isWithinRadius(closeOrder, origin), true);
  assert.equal(isWithinRadius(farOrder, origin), false);
});

test("isOrderActive and isGroupActive respect status and 60m expiry", () => {
  const now = 1_000_000;
  assert.equal(
    isOrderActive({ status: "open", expiresAtMs: now + 10_000 }, now),
    true
  );
  assert.equal(
    isOrderActive({ status: "open", expiresAtMs: now - 1 }, now),
    false
  );
  assert.equal(
    isOrderActive({ status: "completed", expiresAtMs: now + 10_000 }, now),
    false
  );

  assert.equal(
    isGroupActive({ status: "active", memberIds: ["u1", "u2"], expiresAtMs: now + 10_000 }, now),
    true
  );
  assert.equal(
    isGroupActive({ status: "active", memberIds: ["u1"], expiresAtMs: now + 10_000 }, now),
    false
  );
  assert.equal(
    isGroupActive({ status: "active", memberIds: ["u1", "u2"], expiresAtMs: now - 1 }, now),
    false
  );
  assert.equal(ACTIVE_GROUP_DURATION_MS, 30 * 60 * 1000);
  assert.equal(
    isGroupActive(
      {
        status: "active",
        memberIds: ["u1", "u2"],
        activeGroupExpiresAt: null,
        expiresAtMs: now + 60_000,
      },
      now
    ),
    true
  );
  assert.equal(
    isGroupActive(
      {
        status: "active",
        memberIds: ["u1", "u2"],
        activeGroupStartedAt: now,
        activeGroupExpiresAt: now + ACTIVE_GROUP_DURATION_MS,
      },
      now + ACTIVE_GROUP_DURATION_MS - 1
    ),
    true
  );
  assert.equal(
    isGroupActive(
      {
        status: "active",
        memberIds: ["u1", "u2"],
        activeGroupStartedAt: now,
        activeGroupExpiresAt: now + ACTIVE_GROUP_DURATION_MS,
      },
      now + ACTIVE_GROUP_DURATION_MS
    ),
    false
  );
  assert.equal(
    isGroupActive({ status: "closed", memberIds: ["u1", "u2"], expiresAtMs: now + 10_000 }, now),
    false
  );
  assert.equal(canFormGroup(1), false);
  assert.equal(canFormGroup(2), true);
  assert.equal(
    isPastGroupHistory({ status: "solo_closed", isSolo: true, memberIds: ["u1"], expiresAtMs: now + 10_000 }, now),
    false
  );
  assert.equal(
    isPastGroupHistory({ status: "completed", memberIds: ["u1", "u2"], expiresAtMs: now + 10_000 }, now),
    true
  );
});

test("validateOrderInput rejects unsupported platforms and low amounts", () => {
  const badPlatform = validateOrderInput({
    platform: "zomato",
    myAmount: 100,
    targetCart: 200,
    deliveryFee: 30,
  });
  assert.equal(badPlatform.valid, false);

  const lowAmount = validateOrderInput({
    platform: "zepto",
    myAmount: 10,
    targetCart: 200,
    deliveryFee: 30,
  });
  assert.equal(lowAmount.valid, false);

  const equalCartAndTarget = validateOrderInput({
    platform: "blinkit",
    myAmount: 199,
    targetCart: 199,
  });
  assert.equal(equalCartAndTarget.valid, false);
  assert.equal(equalCartAndTarget.error, "My Cart must be less than Target amount.");

  const cartGreaterThanTarget = validateOrderInput({
    platform: "blinkit",
    myAmount: 250,
    targetCart: 199,
  });
  assert.equal(cartGreaterThanTarget.valid, false);

  const maxCapTooLow = validateOrderInput({
    platform: "blinkit",
    myAmount: 100,
    targetCart: 199,
    maxCap: 150,
  });
  assert.equal(maxCapTooLow.valid, false);

  const valid = validateOrderInput({
    orderType: "immediate",
    platform: "blinkit",
    myAmount: "120",
    targetCart: "199",
    maxCap: "300",
    waitMinutes: 15,
    deliveryFee: "25",
    note: "  Gate 2  ",
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.normalized, {
    orderType: "immediate",
    scheduledTime: "",
    platform: "blinkit",
    myAmount: 120,
    targetCart: 199,
    maxCap: 300,
    waitMinutes: 15,
    deliveryFee: 25,
    note: "Gate 2",
  });
});

test("validateJoinInput enforces minimum ₹15 contribution", () => {
  assert.equal(validateJoinInput({ contributionAmount: 10 }).valid, false);
  const ok = validateJoinInput({ contributionAmount: "45", itemNote: "Milk" });
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized.contributionAmount, 45);
  assert.equal(ok.normalized.itemNote, "Milk");
});
