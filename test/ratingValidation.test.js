import test from "node:test";
import assert from "node:assert/strict";
import { validateRatingsSubmission } from "../src/services/ratingValidation.js";

test("non-host must rate the host", () => {
  const missingHost = validateRatingsSubmission({
    fromUserId: "m1",
    isHost: false,
    hostUid: "host",
    ratingsByUser: {
      m2: { stars: 5, reason: "" },
    },
  });
  assert.equal(missingHost.valid, false);
  assert.match(missingHost.error, /Host/i);

  const ratedHost5 = validateRatingsSubmission({
    fromUserId: "m1",
    isHost: false,
    hostUid: "host",
    ratingsByUser: {
      host: { stars: 5, reason: "" },
    },
  });
  assert.equal(ratedHost5.valid, true);
  assert.equal(ratedHost5.entries.length, 1);
});

test("ratings below 5 stars require a non-empty reason", () => {
  const emptyReason = validateRatingsSubmission({
    fromUserId: "m1",
    isHost: false,
    hostUid: "host",
    ratingsByUser: {
      host: { stars: 4, reason: "   " },
    },
  });
  assert.equal(emptyReason.valid, false);
  assert.match(emptyReason.error, /reason/i);

  const validReason = validateRatingsSubmission({
    fromUserId: "m1",
    isHost: false,
    hostUid: "host",
    ratingsByUser: {
      host: { stars: 3, reason: "Delayed response" },
    },
  });
  assert.equal(validReason.valid, true);
  assert.equal(validReason.entries[0].reason, "Delayed response");
});

test("host can submit optional ratings or skip, and no one can rate themselves", () => {
  const hostOptional = validateRatingsSubmission({
    fromUserId: "host",
    isHost: true,
    hostUid: "host",
    ratingsByUser: {},
  });
  assert.equal(hostOptional.valid, true);

  const selfRating = validateRatingsSubmission({
    fromUserId: "host",
    isHost: true,
    hostUid: "host",
    ratingsByUser: {
      host: { stars: 5, reason: "" },
    },
  });
  assert.equal(selfRating.valid, false);
  assert.match(selfRating.error, /yourself/i);
});
