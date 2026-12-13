export const PLATFORMS = [
  { id: "blinkit", name: "Blinkit", accent: "#f8cb46", text: "#1f1f1f" },
  { id: "instamart", name: "Instamart", accent: "#fc8019", text: "#ffffff" },
  { id: "zepto", name: "Zepto", accent: "#7b2cbf", text: "#ffffff" },
];

export const PLATFORM_IDS = PLATFORMS.map((p) => p.id);

export const MAX_DISTANCE_METERS = 150;
export const ORDER_EXPIRY_MS = 15 * 60 * 1000; // default 15 minutes
export const ACTIVE_GROUP_DURATION_MS = 30 * 60 * 1000; // 30 minutes active group window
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

export function isPastGroupHistory(group, nowMs = Date.now()) {
  if (!group || group.isSolo) return false;
  if ((group.memberIds?.length || 0) < 2) return false;
  return !isGroupActive(group, nowMs);
}
