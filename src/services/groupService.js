import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";

export function subscribeMyGroups(uid, callback) {
  if (!uid) {
    callback([]);
    return () => {};
  }

  const q = query(
    collection(db, "groups"),
    where("memberIds", "array-contains", uid)
  );

  return onSnapshot(
    q,
    (snap) => {
      const groups = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      callback(groups);
    },
    (err) => {
      console.error("Groups listener error:", err);
      callback([]);
    }
  );
}

export function subscribeGroupMessages(groupId, callback) {
  if (!groupId) {
    callback([]);
    return () => {};
  }

  const q = query(
    collection(db, "groups", groupId, "messages"),
    orderBy("createdAtMs", "asc")
  );

  return onSnapshot(
    q,
    (snap) => {
      const messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(messages);
    },
    (err) => {
      console.error("Messages listener error:", err);
      callback([]);
    }
  );
}

export async function sendGroupMessage({ groupId, user, profile, text }) {
  const trimmed = (text || "").trim();
  if (!groupId || !user?.uid || !trimmed) return;

  const msgRef = doc(collection(db, "groups", groupId, "messages"));
  await setDoc(msgRef, {
    senderId: user.uid,
    senderName: profile?.name || user.displayName || "Member",
    text: trimmed.slice(0, 500),
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function sendSystemGroupMessage({
  groupId,
  text,
  type = "bill_split",
  billData = null,
}) {
  const trimmed = (text || "").trim();
  if (!groupId || !trimmed) return;

  const msgRef = doc(collection(db, "groups", groupId, "messages"));
  await setDoc(msgRef, {
    senderId: "system",
    senderName: "OrderNearMe Bot",
    type,
    billData,
    text: trimmed,
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function saveGroupBillSplit({ groupId, billSplit }) {
  if (!groupId || !billSplit) return;
  await updateDoc(doc(db, "groups", groupId), {
    billSplit,
    updatedAtMs: Date.now(),
  });
}

export async function toggleBillMemberPaid({ groupId, billSplit, memberUid }) {
  if (!groupId || !billSplit || !Array.isArray(billSplit.items)) return;
  const updatedItems = billSplit.items.map((item) =>
    item.uid === memberUid ? { ...item, paid: !item.paid } : item
  );
  await updateDoc(doc(db, "groups", groupId), {
    billSplit: {
      ...billSplit,
      items: updatedItems,
    },
    updatedAtMs: Date.now(),
  });
}

export async function updateGroupOrderStage({ groupId, stage }) {
  if (!groupId || !stage) return;
  await updateDoc(doc(db, "groups", groupId), {
    orderStage: stage,
    orderStageUpdatedAtMs: Date.now(),
  });
  await sendSystemGroupMessage({
    groupId,
    type: "status_update",
    text: `Status updated: ${stage}`,
  });
}
