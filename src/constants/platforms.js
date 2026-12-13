export const PLATFORMS = [
  { id: "blinkit", name: "Blinkit", accent: "#f8cb46", text: "#1f1f1f" },
  { id: "instamart", name: "Instamart", accent: "#fc8019", text: "#ffffff" },
  { id: "zepto", name: "Zepto", accent: "#7b2cbf", text: "#ffffff" },
];

export const PLATFORM_IDS = PLATFORMS.map((p) => p.id);

export const MAX_DISTANCE_METERS = 150;
export const ORDER_EXPIRY_MS = 15 * 60 * 1000; // default 15 minutes
export const ACTIVE_GROUP_DURATION_MS = 30 * 60 * 1000; // 30 minutes active group window
export const SCHEDULED_WINDOW_MS = 60 * 60 * 1000; // last 1 hour before scheduled time
export const SCHEDULED_BLOCKING_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours concurrency window
export const SCHEDULED_MIN_ADVANCE_MS = 15 * 60 * 1000; // minimum 15 mins in future
export const SCHEDULED_MAX_ADVANCE_MS = 7 * 24 * 60 * 60 * 1000; // max 7 days ahead
export const WAIT_DURATIONS = [5, 10, 15, 30];
export const ORDER_TYPES = ["immediate", "scheduled"];
export const EXTENSION_MS = 5 * 60 * 1000; // +5 minutes
export const MAX_EXTENSIONS = 2;
export const MAX_SEATS = 6;
export const MIN_CONTRIBUTION = 15;

export function isOrderActive(order, nowMs = Date.now()) {
  if (!order) return false;
  const activeStatuses = ["waiting", "open", "scheduled", "matched", "ready_to_close"];
  if (!activeStatuses.includes(order.status)) return false;
  if (typeof order.expiresAtMs === "number" && order.expiresAtMs <= nowMs) {
    return false;
  }
  return true;
}

export function isGroupActive(group, nowMs = Date.now()) {
  if (!group || group.isSolo) return false;
  if ((group.memberIds?.length || 0) < 2) return false;
  if (
    group.status === "completed" ||
    group.status === "closed" ||
    group.status === "solo_closed" ||
    group.status === "expired"
  ) {
    return false;
  }
  const expiry =
    typeof group.activeGroupExpiresAt === "number"
      ? group.activeGroupExpiresAt
      : group.expiresAtMs;
  if (typeof expiry === "number" && expiry <= nowMs) {
    return false;
  }
  return true;
}

export function canFormGroup(memberCount) {
  return Number(memberCount || 0) >= 2;
}

export function formatPlatformName(platform) {
  const id = String(platform || "").toLowerCase().trim();
  if (id === "blinkit") return "Blinkit";
  if (id === "instamart") return "Swiggy Instamart";
  if (id === "zepto") return "Zepto";
  return platform || "Quick Commerce";
}

export function getTargetAmount(order) {
  if (!order) return 0;
  return Number(order.targetCart ?? order.targetAmount ?? order.myAmount ?? 0) || 0;
}

export function getCurrentCartAmount(order) {
  if (!order) return 0;
  return (
    Number(
      order.acceptedCartValue ??
        order.currentCart ??
        order.currentAmount ??
        order.myAmount ??
        0
    ) || 0
  );
}

export function getRemainingAmount(order) {
  return Math.max(0, getTargetAmount(order) - getCurrentCartAmount(order));
}

export function toEpochMs(val) {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val && typeof val.toMillis === "function") return val.toMillis();
  if (val && typeof val.seconds === "number") return val.seconds * 1000;
  return null;
}

export function getScheduledOrderState(order, nowMs = Date.now()) {
  if (!order) {
    return {
      isScheduled: false,
      targetTime: null,
      msRemaining: 0,
      requestsOpenAt: null,
      isBeforeLastHour: false,
      isInsideLastHour: false,
      isPastScheduledTime: false,
      formattedDateTime: "",
      formattedRequestsOpenAt: "",
    };
  }
  const scheduledMs = toEpochMs(order.scheduledAt);
  const expiresMs = toEpochMs(order.expiresAtMs) ?? toEpochMs(order.expiresAt);
  const targetTime = scheduledMs ?? expiresMs;
  const msRemaining = typeof targetTime === "number" ? targetTime - nowMs : 0;
  const isScheduled = Boolean(
    order.orderType === "scheduled" ||
      order.status === "scheduled" ||
      scheduledMs !== null ||
      msRemaining > SCHEDULED_WINDOW_MS
  );
  const isBeforeLastHour = isScheduled && msRemaining > SCHEDULED_WINDOW_MS;
  const isInsideLastHour =
    isScheduled && msRemaining > 0 && msRemaining <= SCHEDULED_WINDOW_MS;
  const isPastScheduledTime =
    isScheduled && typeof targetTime === "number" && nowMs >= targetTime;
  const requestsOpenAt =
    typeof targetTime === "number" ? targetTime - SCHEDULED_WINDOW_MS : null;

  return {
    isScheduled,
    targetTime,
    msRemaining,
    requestsOpenAt,
    isBeforeLastHour,
    isInsideLastHour,
    isPastScheduledTime,
    formattedDateTime: targetTime ? formatScheduledDateTime(targetTime) : "",
    formattedRequestsOpenAt: requestsOpenAt
      ? formatScheduledOpenTime(targetTime)
      : "",
  };
}

export function isScheduledOrder(item) {
  return getScheduledOrderState(item).isScheduled;
}

export function isScheduledBeforeWindow(order, nowMs = Date.now()) {
  return getScheduledOrderState(order, nowMs).isBeforeLastHour;
}

export function isScheduledInsideLastHour(order, nowMs = Date.now()) {
  return getScheduledOrderState(order, nowMs).isInsideLastHour;
}

export function isBlockingActiveOrder(order, nowMs = Date.now()) {
  if (!order || !isOrderActive(order, nowMs) || order.status === "matched") {
    return false;
  }
  const sched = getScheduledOrderState(order, nowMs);
  if (sched.isScheduled && typeof sched.targetTime === "number") {
    return sched.msRemaining <= SCHEDULED_BLOCKING_WINDOW_MS;
  }
  return true;
}

export function formatScheduledDateTime(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "";
  const date = new Date(ms);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayDiff = Math.round((startOfTarget - startOfToday) / (24 * 60 * 60 * 1000));

  const timeStr = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  if (dayDiff === 0) return `Today, ${timeStr}`;
  if (dayDiff === 1) return `Tomorrow, ${timeStr}`;
  const dateStr = date.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${dateStr}, ${timeStr}`;
}

export function formatScheduledOpenTime(scheduledAtMs) {
  if (typeof scheduledAtMs !== "number" || !Number.isFinite(scheduledAtMs)) return "";
  return new Date(scheduledAtMs - SCHEDULED_WINDOW_MS).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function isPastGroupHistory(group, nowMs = Date.now()) {
  if (!group || group.isSolo) return false;
  if ((group.memberIds?.length || 0) < 2) return false;
  return !isGroupActive(group, nowMs);
}
