import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import { formatPlatformName, isScheduledOrder } from "../constants/platforms";
import { createNotification } from "./notificationService";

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

  const senderName = profile?.name || user.displayName || "Member";
  const preview = trimmed.slice(0, 500);

  const msgRef = doc(collection(db, "groups", groupId, "messages"));
  await setDoc(msgRef, {
    senderId: user.uid,
    senderName,
    text: preview,
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });

  // Notify other room members with collapsing chat tag
  try {
    const groupSnap = await getDoc(doc(db, "groups", groupId));
    if (groupSnap.exists()) {
      const groupData = groupSnap.data();
      const platformName = formatPlatformName(groupData.platform);
      const recipients = (groupData.memberIds || []).filter(
        (uid) => uid && uid !== user.uid
      );
      await Promise.all(
        recipients.map((recipientId) =>
          createNotification({
            recipientId,
            senderId: user.uid,
            title: `${senderName} · ${platformName} group`,
            body: preview.slice(0, 120),
            type: "chat_message",
            tag: `chat-${groupId}`,
            groupId,
            deepLink: `/?room=${groupId}`,
          })
        )
      );
    }
  } catch (err) {
    console.warn("Chat notification skipped:", err);
  }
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

export async function toggleBillMemberPaid({
  groupId,
  billSplit,
  memberUid,
  hostUid = "",
  hostName = "Host",
}) {
  if (!groupId || !billSplit || !Array.isArray(billSplit.items)) return;
  let targetItem = null;
  const updatedItems = billSplit.items.map((item) => {
    if (item.uid === memberUid) {
      const nextPaid = !item.paid;
      targetItem = { ...item, paid: nextPaid };
      return targetItem;
    }
    return item;
  });

  await updateDoc(doc(db, "groups", groupId), {
    billSplit: {
      ...billSplit,
      items: updatedItems,
    },
    updatedAtMs: Date.now(),
  });

  if (targetItem?.paid) {
    await createNotification({
      recipientId: memberUid,
      senderId: hostUid,
      title: "Marked as Paid ✓",
      body: `${hostName} confirmed your ₹${targetItem.finalPayable} share.`,
      type: "bill_paid",
      tag: `paid-${groupId}-${memberUid}`,
      deepLink: `/?room=${groupId}`,
    });
  }
}

export async function updateGroupOrderStage({
  groupId,
  stage,
  hostUid = "",
  hostName = "Host",
}) {
  if (!groupId || !stage) return;
  const groupSnap = await getDoc(doc(db, "groups", groupId));
  if (groupSnap.exists()) {
    const gData = groupSnap.data();
    if (
      isScheduledOrder(gData) &&
      (gData.memberIds?.length || 1) >= 2 &&
      Date.now() < gData.scheduledAt
    ) {
      throw new Error("Ordering stages unlock at the scheduled time.");
    }
  }
  await updateDoc(doc(db, "groups", groupId), {
    orderStage: stage,
    orderStageUpdatedAtMs: Date.now(),
  });
  await sendSystemGroupMessage({
    groupId,
    type: "status_update",
    text: `Status updated: ${stage}`,
  });

  try {
    const groupSnap = await getDoc(doc(db, "groups", groupId));
    if (groupSnap.exists()) {
      const groupData = groupSnap.data();
      const platformName = formatPlatformName(groupData.platform);
      const creatorId = hostUid || groupData.creatorId || groupData.ownerId || "";
      const resolvedHostName = hostName || groupData.creatorName || "Host";
      const recipients = (groupData.memberIds || []).filter(
        (uid) => uid && uid !== creatorId
      );

      let title = `Order update · ${platformName}`;
      let body = `${resolvedHostName} updated status to ${stage}.`;
      let requireInteraction = false;

      if (stage === "Ordering") {
        title = `Ordering · ${platformName}`;
        body = `${resolvedHostName} is placing the ${platformName} order.`;
      } else if (stage === "Order Placed") {
        title = `Order placed on ${platformName}!`;
        body = `${resolvedHostName} placed the combined ${platformName} order.`;
      } else if (stage === "Arrived at Gate") {
        title = "Order arrived at gate!";
        body = `Head down to collect your ${platformName} items from ${resolvedHostName}.`;
        requireInteraction = true;
      }

      await Promise.all(
        recipients.map((recipientId) =>
          createNotification({
            recipientId,
            senderId: creatorId,
            title,
            body,
            type: "order_stage",
            tag: `stage-${groupId}`,
            groupId,
            deepLink: `/?room=${groupId}`,
            requireInteraction,
          })
        )
      );
    }
  } catch (err) {
    console.warn("Stage notification skipped:", err);
  }
}
