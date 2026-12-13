import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  formatPlatformName,
  formatScheduledDateTime,
  formatScheduledOpenTime,
  isScheduledBeforeWindow,
  isScheduledOrder,
} from "../constants/platforms";
import { validateJoinInput } from "./orderValidation";
import { createNotification } from "./notificationService";
import { fetchUserRatingSummary } from "./ratingService";

export function subscribeMyRequests(requesterId, callback) {
  if (!requesterId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, "joinRequests"),
    where("requesterId", "==", requesterId)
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
      console.error("My requests listener error:", err);
      callback([]);
    }
  );
}

export function subscribeIncomingRequests(ownerId, callback) {
  if (!ownerId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, "joinRequests"),
    where("ownerId", "==", ownerId)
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
      console.error("Incoming requests listener error:", err);
      callback([]);
    }
  );
}

export async function sendJoinRequest({ user, profile, order, input }) {
  if (!user?.uid) throw new Error("You must be signed in.");
  if (!order?.id) throw new Error("Invalid order.");
  if (order.creatorId === user.uid || order.ownerId === user.uid) {
    throw new Error("You cannot join your own order.");
  }
  if (isScheduledBeforeWindow(order, Date.now())) {
    throw new Error(
      `Join requests open 1 hour before (${formatScheduledOpenTime(order.scheduledAt)}).`
    );
  }

  const validation = validateJoinInput(input);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { contributionAmount, itemNote } = validation.normalized;
  const reqRef = doc(collection(db, "joinRequests"));

  await setDoc(reqRef, {
    orderId: order.id,
    groupId: order.groupId || "",
    ownerId: order.ownerId || order.creatorId,
    creatorId: order.creatorId || order.ownerId,
    platform: order.platform,
    requesterId: user.uid,
    requesterName: profile?.name || user.displayName || "User",
    requesterAddress: profile?.address || "",
    requesterGender: profile?.gender || "",
    contributionAmount,
    itemNote,
    status: "pending",
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });

  const requesterName = profile?.name || user.displayName || "User";
  const platformName = formatPlatformName(order.platform);
  const ratingSummary = await fetchUserRatingSummary(user.uid);
  const ratingStr = ratingSummary.averageRating.toFixed(1);

  const schedSuffix = isScheduledOrder(order)
    ? ` (Scheduled: ${formatScheduledDateTime(order.scheduledAt)})`
    : "";

  await createNotification({
    recipientId: order.ownerId || order.creatorId,
    senderId: user.uid,
    title: `New join request (₹${contributionAmount})`,
    body: `${requesterName} (★ ${ratingStr}) wants to join your ${platformName} order${schedSuffix}.`,
    type: "join_request",
    tag: `join-req-${order.id}`,
    deepLink: "/?tab=request",
  });

  return reqRef.id;
}

export async function withdrawJoinRequest(reqId) {
  if (!reqId) throw new Error("Missing request ID.");
  await updateDoc(doc(db, "joinRequests", reqId), {
    status: "withdrawn",
    updatedAtMs: Date.now(),
  });
}

/**
 * Automatically withdraws all other pending join requests for a requester
 * once they have been accepted into an active group.
 */
export async function autoWithdrawOtherPendingRequests(requesterId, acceptedOrderId = "") {
  if (!requesterId) return;
  try {
    const q = query(
      collection(db, "joinRequests"),
      where("requesterId", "==", requesterId),
      where("status", "==", "pending")
    );
    const snap = await getDocs(q);
    const nowMs = Date.now();
    await Promise.all(
      snap.docs
        .filter((d) => d.data().orderId !== acceptedOrderId)
        .map((d) =>
          updateDoc(doc(db, "joinRequests", d.id), {
            status: "auto_withdrawn",
            updatedAtMs: nowMs,
          })
        )
    );
  } catch (err) {
    console.warn("Auto-withdraw pending requests failed:", err);
  }
}

export async function respondToJoinRequest({ req, decision }) {
  if (!req?.id) throw new Error("Missing request.");
  if (decision !== "accepted" && decision !== "rejected") {
    throw new Error("Invalid decision.");
  }

  if (decision === "accepted") {
    const nowMs = Date.now();

    if (req.orderId) {
      const orderSnap = await getDoc(doc(db, "orders", req.orderId));
      if (orderSnap.exists()) {
        const orderData = orderSnap.data();
        if (isScheduledBeforeWindow(orderData, nowMs)) {
          throw new Error(
            `Cannot accept requests until 1 hour before (${formatScheduledOpenTime(
              orderData.scheduledAt
            )}).`
          );
        }
        const currentTotal =
          orderData.acceptedCartValue ?? orderData.currentCart ?? orderData.myAmount ?? 0;
        if (
          typeof orderData.maxCap === "number" &&
          currentTotal + (req.contributionAmount || 0) > orderData.maxCap
        ) {
          throw new Error(
            `Cannot accept: exceeds Max Cap of ₹${orderData.maxCap}.`
          );
        }
      }
    }

    await updateDoc(doc(db, "joinRequests", req.id), {
      status: decision,
      respondedAtMs: nowMs,
    });

    if (req.groupId) {
      const groupRef = doc(db, "groups", req.groupId);
      const groupSnap = await getDoc(groupRef);
      const existingData = groupSnap.exists() ? groupSnap.data() : null;
      const hasFormedGroup = typeof existingData?.activeGroupExpiresAt === "number";

      const memberEntry = {
        uid: req.requesterId,
        name: req.requesterName || "Member",
        address: req.requesterAddress || "",
        gender: req.requesterGender || "",
        itemNote: req.itemNote || "",
        amount: req.contributionAmount || 0,
        role: "member",
      };

      if (groupSnap.exists()) {
        const updatePayload = {
          status: "active",
          memberIds: arrayUnion(req.requesterId),
          members: arrayUnion(memberEntry),
          currentCart: increment(req.contributionAmount || 0),
        };
        if (!hasFormedGroup) {
          updatePayload.activeGroupExpiresAt = null;
        }
        await updateDoc(groupRef, updatePayload);
      } else {
        await setDoc(groupRef, {
          orderId: req.orderId || "",
          creatorId: req.creatorId || req.ownerId,
          ownerId: req.ownerId || req.creatorId,
          platform: req.platform || "",
          status: "active",
          activeGroupExpiresAt: null,
          memberIds: [req.ownerId || req.creatorId, req.requesterId],
          members: [memberEntry],
          currentCart: req.contributionAmount || 0,
          createdAtMs: nowMs,
          createdAt: serverTimestamp(),
        });
      }
    }

    if (req.orderId) {
      await updateDoc(doc(db, "orders", req.orderId), {
        acceptedRequesterIds: arrayUnion(req.requesterId),
        memberCount: increment(1),
        participantCount: increment(1),
        currentCart: increment(req.contributionAmount || 0),
        acceptedCartValue: increment(req.contributionAmount || 0),
      });
    }
  } else {
    await updateDoc(doc(db, "joinRequests", req.id), {
      status: decision,
      respondedAtMs: Date.now(),
    });
  }

  const platformName = formatPlatformName(req.platform);
  let hostName = "Host";
  let schedSuffix = "";
  if (req.orderId) {
    try {
      const oSnap = await getDoc(doc(db, "orders", req.orderId));
      if (oSnap.exists()) {
        const oData = oSnap.data();
        hostName = oData?.creatorName || "Host";
        if (isScheduledOrder(oData)) {
          schedSuffix = ` (${formatScheduledDateTime(oData.scheduledAt)})`;
        }
      }
    } catch {
      // Ignore
    }
  }

  await createNotification({
    recipientId: req.requesterId,
    senderId: req.ownerId || req.creatorId || "",
    title:
      decision === "accepted"
        ? `Request accepted · ${platformName}${schedSuffix}`
        : "Join request declined",
    body:
      decision === "accepted"
        ? `${hostName} accepted your ₹${req.contributionAmount || 0} request. Tap to open group chat.`
        : `Your request for ${hostName}'s ${platformName} order was declined.`,
    type: decision === "accepted" ? "accepted" : "rejected",
    tag: `req-${req.orderId || req.id}`,
    deepLink:
      decision === "accepted" && req.groupId
        ? `/?room=${req.groupId}`
        : "/?tab=request",
  });
}
