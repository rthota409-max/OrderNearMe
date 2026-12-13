import test from "node:test";
import assert from "node:assert/strict";
import { GENDER_OPTIONS, validateProfileInput } from "../src/services/profileValidation.js";

test("validateProfileInput accepts valid profile details", () => {
  const result = validateProfileInput({
    name: "  Ramcharan Thota  ",
    age: "21",
    gender: "Male",
    address: "  Hostel Block B, Room 204  ",
  });

  assert.equal(result.valid, true);
  assert.equal(result.error, null);
  assert.deepEqual(result.normalized, {
    name: "Ramcharan Thota",
    age: 21,
    gender: "Male",
    address: "Hostel Block B, Room 204",
  });
});

test("validateProfileInput rejects short name", () => {
  const result = validateProfileInput({
    name: "A",
    age: 20,
    gender: "Female",
    address: "Hostel 1, Room 12",
  });

  assert.equal(result.valid, false);
  assert.match(result.error, /name/i);
});

test("validateProfileInput rejects invalid age", () => {
  const tooYoung = validateProfileInput({
    name: "Ramcharan",
    age: 10,
    gender: "Male",
    address: "Hostel 1, Room 12",
  });
  const decimalAge = validateProfileInput({
    name: "Ramcharan",
    age: 20.5,
    gender: "Male",
    address: "Hostel 1, Room 12",
  });

  assert.equal(tooYoung.valid, false);
  assert.equal(decimalAge.valid, false);
});

test("validateProfileInput rejects invalid gender", () => {
  const result = validateProfileInput({
    name: "Ramcharan",
    age: 20,
    gender: "InvalidOption",
    address: "Hostel 1, Room 12",
  });

  assert.equal(result.valid, false);
  assert.ok(GENDER_OPTIONS.includes("Prefer not to say"));
});

test("validateProfileInput rejects short address", () => {
  const result = validateProfileInput({
    name: "Ramcharan",
    age: 20,
    gender: "Male",
    address: "123",
  });

  assert.equal(result.valid, false);
  assert.match(result.error, /address/i);
});
