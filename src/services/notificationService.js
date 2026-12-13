import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";

export function subscribeNotifications(uid, callback) {
  if (!uid) {
    callback([]);
    return () => {};
  }

  const q = query(
    collection(db, "notifications"),
    where("recipientId", "==", uid)
  );

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      callback(items);
    },
    (err) => {
      console.error("Notifications listener error:", err);
      callback([]);
    }
  );
}

export async function createNotification({
  docId = "",
  recipientId,
  senderId = "",
  title,
  body,
  type = "info",
  tag = "",
  deepLink = "/?tab=request",
  groupId = "",
  requireInteraction = false,
}) {
  if (!recipientId) return;
  // Never notify a user about their own action
  if (senderId && recipientId === senderId) return;

  try {
    const ref = docId
      ? doc(db, "notifications", docId)
      : doc(collection(db, "notifications"));
    if (docId) {
      const existing = await getDoc(ref);
      if (existing.exists()) return;
    }
    await setDoc(ref, {
      recipientId,
      senderId,
      title,
      body,
      type,
      tag: tag || `${type}-${ref.id}`,
      deepLink,
      groupId,
      requireInteraction: Boolean(requireInteraction),
      isRead: false,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("Notification skipped:", err);
  }
}

export async function markNotificationRead(notificationId) {
  if (!notificationId) return;
  await updateDoc(doc(db, "notifications", notificationId), {
    isRead: true,
    readAtMs: Date.now(),
  });
}

export async function markAllNotificationsRead(notifications = []) {
  const unread = notifications.filter((n) => !n.isRead && n.id);
  if (unread.length === 0) return;
  const nowMs = Date.now();
  await Promise.all(
    unread.map((n) =>
      updateDoc(doc(db, "notifications", n.id), {
        isRead: true,
        readAtMs: nowMs,
      })
    )
  );
}
