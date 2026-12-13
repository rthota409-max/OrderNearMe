import { MIN_CONTRIBUTION, PLATFORM_IDS } from "../constants/platforms.js";

export function validateOrderInput({ platform, myAmount, targetCart, deliveryFee, note }) {
  if (!PLATFORM_IDS.includes(platform)) {
    return { valid: false, error: "Please select Blinkit, Instamart, or Zepto." };
  }

  const parsedMyAmount = Number(myAmount);
  if (!Number.isFinite(parsedMyAmount) || parsedMyAmount < MIN_CONTRIBUTION) {
    return {
      valid: false,
      error: `Your cart amount must be at least ₹${MIN_CONTRIBUTION}.`,
    };
  }

  const parsedTargetCart = Number(targetCart);
  if (!Number.isFinite(parsedTargetCart) || parsedTargetCart < parsedMyAmount) {
    return {
      valid: false,
      error: "Target cart must be at least your own cart amount.",
    };
  }

  const parsedDeliveryFee = Number(deliveryFee || 0);
  if (!Number.isFinite(parsedDeliveryFee) || parsedDeliveryFee < 0 || parsedDeliveryFee > 500) {
    return { valid: false, error: "Delivery fee must be between ₹0 and ₹500." };
  }

  return {
    valid: true,
    error: null,
    normalized: {
      platform,
      myAmount: Math.round(parsedMyAmount),
      targetCart: Math.round(parsedTargetCart),
      deliveryFee: Math.round(parsedDeliveryFee),
      note: (note || "").trim().slice(0, 140),
    },
  };
}

export function validateJoinInput({ contributionAmount, itemNote }) {
  const amount = Number(contributionAmount);
  if (!Number.isFinite(amount) || amount < MIN_CONTRIBUTION) {
    return {
      valid: false,
      error: `Minimum contribution is ₹${MIN_CONTRIBUTION}.`,
    };
  }

  return {
    valid: true,
    error: null,
    normalized: {
      contributionAmount: Math.round(amount),
      itemNote: (itemNote || "").trim().slice(0, 140),
    },
  };
}
