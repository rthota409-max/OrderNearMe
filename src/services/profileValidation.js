export const GENDER_OPTIONS = [
  "Male",
  "Female",
  "Non-binary",
  "Prefer not to say",
];

export function validateProfileInput({ name, age, gender, address }) {
  const trimmedName = (name || "").trim();
  if (trimmedName.length < 2) {
    return { valid: false, error: "Please enter your full name (at least 2 characters)." };
  }

  const numericAge = Number(age);
  if (!Number.isInteger(numericAge) || numericAge < 13 || numericAge > 100) {
    return { valid: false, error: "Please enter a valid age between 13 and 100." };
  }

  if (!GENDER_OPTIONS.includes(gender)) {
    return { valid: false, error: "Please select your gender." };
  }

  const trimmedAddress = (address || "").trim();
  if (trimmedAddress.length < 4) {
    return { valid: false, error: "Please type your address (hostel, block, or street)." };
  }

  return {
    valid: true,
    error: null,
    normalized: {
      name: trimmedName,
      age: numericAge,
      gender,
      address: trimmedAddress,
    },
  };
}
