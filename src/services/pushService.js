import { arrayUnion, doc, updateDoc } from "firebase/firestore";
import { getToken } from "firebase/messaging";
import { db, getMessagingIfSupported } from "../firebase";

const DISMISS_PREFIX = "onm_notif_prompt_dismissed_";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const shownOSNotifIds = new Set();

export function getNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export function shouldPromptNotifications(uid, profile) {
  if (!uid || !profile?.profileCompleted) return false;
  if (getNotificationPermission() !== "default") return false;
  if (profile.notificationsEnabled === false) return false;

  try {
    const dismissedAt = Number(localStorage.getItem(`${DISMISS_PREFIX}${uid}`)) || 0;
    if (dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS) {
      return false;
    }
  } catch {
    // Ignore storage error
  }
  return true;
}

export function dismissNotificationPrompt(uid) {
  if (!uid) return;
  try {
    localStorage.setItem(`${DISMISS_PREFIX}${uid}`, String(Date.now()));
  } catch {
    // Ignore storage error
  }
}

export async function enablePushNotifications(uid) {
  if (!uid) return { permission: "denied", token: null };
  const current = getNotificationPermission();
  if (current === "unsupported") {
    return { permission: "unsupported", token: null };
  }

  const permission =
    current === "granted" ? "granted" : await Notification.requestPermission();

  if (permission !== "granted") {
    await updateDoc(doc(db, "users", uid), {
      notificationsEnabled: false,
    }).catch(() => {});
    return { permission, token: null };
  }

  let fcmToken = null;
  try {
    const messaging = await getMessagingIfSupported();
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (messaging && vapidKey && "serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      fcmToken = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration: registration,
      });
    }
  } catch (err) {
    console.warn("FCM token fetch skipped:", err?.message || err);
  }

  const updatePayload = { notificationsEnabled: true };
  if (fcmToken) {
    updatePayload.fcmTokens = arrayUnion(fcmToken);
  }
  await updateDoc(doc(db, "users", uid), updatePayload).catch(() => {});

  return { permission, token: fcmToken };
}

export async function updateNotificationPreferences(uid, prefs) {
  if (!uid) return;
  await updateDoc(doc(db, "users", uid), prefs);
}

export async function dispatchLocalOSNotification({
  id,
  title,
  body,
  tag,
  deepLink = "/",
  requireInteraction = false,
}) {
  if (getNotificationPermission() !== "granted") return;
  if (id && shownOSNotifIds.has(id)) return;
  if (id) shownOSNotifIds.add(id);

  const options = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: tag || id || "ordernearme-alert",
    requireInteraction: Boolean(requireInteraction),
    data: { deepLink },
  };

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.showNotification) {
        await reg.showNotification(title, options);
        return;
      }
    }
    new Notification(title, options);
  } catch (err) {
    console.warn("OS notification skipped:", err?.message || err);
  }
}
