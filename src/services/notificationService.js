import {
  collection,
  doc,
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

export async function createNotification({ recipientId, title, body, type = "info" }) {
  if (!recipientId) return;
  try {
    const ref = doc(collection(db, "notifications"));
    await setDoc(ref, {
      recipientId,
      title,
      body,
      type,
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
