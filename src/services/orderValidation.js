import {
  MIN_CONTRIBUTION,
  ORDER_TYPES,
  PLATFORM_IDS,
  SCHEDULED_MAX_ADVANCE_MS,
  SCHEDULED_MIN_ADVANCE_MS,
  WAIT_DURATIONS,
} from "../constants/platforms.js";

export function validateOrderInput({
  orderType = "immediate",
  scheduledTime = "",
  scheduledAt = null,
  platform,
  myAmount,
  targetCart,
  maxCap = "",
  waitMinutes = 15,
  deliveryFee = 0,
  note = "",
  nowMs = Date.now(),
}) {
  const normalizedType = ORDER_TYPES.includes(orderType) ? orderType : "immediate";

  let parsedScheduledAt = null;
  if (normalizedType === "scheduled") {
    if (typeof scheduledAt === "number" && Number.isFinite(scheduledAt)) {
      const diff = scheduledAt - nowMs;
      if (diff < SCHEDULED_MIN_ADVANCE_MS) {
        return {
          valid: false,
          error: "Scheduled time must be at least 15 minutes from now.",
        };
      }
      if (diff > SCHEDULED_MAX_ADVANCE_MS) {
        return {
          valid: false,
          error: "Scheduled time must be within the next 7 days.",
        };
      }
      parsedScheduledAt = scheduledAt;
    } else if (!(scheduledTime || "").trim()) {
      return { valid: false, error: "Please select a scheduled date and time." };
    }
  }

  if (!PLATFORM_IDS.includes(platform)) {
    return { valid: false, error: "Please select Blinkit, Instamart, or Zepto." };
  }

  const parsedMyAmount = Number(myAmount);
  if (!Number.isFinite(parsedMyAmount) || parsedMyAmount <= 0 || parsedMyAmount < MIN_CONTRIBUTION) {
    return {
      valid: false,
      error: `My Cart must be at least ₹${MIN_CONTRIBUTION}.`,
    };
  }

  const parsedTargetCart = Number(targetCart);
  if (!Number.isFinite(parsedTargetCart) || parsedTargetCart <= 0 || parsedMyAmount >= parsedTargetCart) {
    return {
      valid: false,
      error: "My Cart must be less than Target amount.",
    };
  }

  let parsedMaxCap = null;
  if (maxCap !== "" && maxCap !== null && maxCap !== undefined) {
    const capNum = Number(maxCap);
    if (!Number.isFinite(capNum) || capNum < parsedTargetCart) {
      return {
        valid: false,
        error: "Max Cap must be greater than or equal to Target.",
      };
    }
    parsedMaxCap = Math.round(capNum);
  }

  const parsedWait = Number(waitMinutes);
  const normalizedWait = WAIT_DURATIONS.includes(parsedWait) ? parsedWait : 15;

  const parsedDeliveryFee = Number(deliveryFee || 0);
  if (!Number.isFinite(parsedDeliveryFee) || parsedDeliveryFee < 0 || parsedDeliveryFee > 500) {
    return { valid: false, error: "Delivery fee must be between ₹0 and ₹500." };
  }

  return {
    valid: true,
    error: null,
    normalized: {
      orderType: normalizedType,
      scheduledTime: normalizedType === "scheduled" ? (scheduledTime || "").trim() : "",
      scheduledAt: normalizedType === "scheduled" ? parsedScheduledAt : null,
      platform,
      myAmount: Math.round(parsedMyAmount),
      targetCart: Math.round(parsedTargetCart),
      maxCap: parsedMaxCap,
      waitMinutes: normalizedWait,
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
