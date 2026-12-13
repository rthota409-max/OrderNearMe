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
import { ACTIVE_GROUP_DURATION_MS } from "../constants/platforms";
import { validateJoinInput } from "./orderValidation";
import { createNotification } from "./notificationService";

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

  await createNotification({
    recipientId: order.ownerId || order.creatorId,
    title: "New join request",
    body: `${profile?.name || user.displayName || "Someone"} wants to join with ₹${contributionAmount}.`,
    type: "join_request",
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

  await updateDoc(doc(db, "joinRequests", req.id), {
    status: decision,
    respondedAtMs: Date.now(),
  });

  if (decision === "accepted") {
    const nowMs = Date.now();

    if (req.groupId) {
      const groupRef = doc(db, "groups", req.groupId);
      const groupSnap = await getDoc(groupRef);
      const existingData = groupSnap.exists() ? groupSnap.data() : null;

      const startedAt =
        typeof existingData?.activeGroupStartedAt === "number"
          ? existingData.activeGroupStartedAt
          : nowMs;
      const expiresAt = startedAt + ACTIVE_GROUP_DURATION_MS;

      const memberEntry = {
        uid: req.requesterId,
        name: req.requesterName || "Member",
        address: req.requesterAddress || "",
        amount: req.contributionAmount || 0,
        role: "member",
      };

      if (groupSnap.exists()) {
        await updateDoc(groupRef, {
          status: "active",
          activeGroupStartedAt: startedAt,
          activeGroupExpiresAt: expiresAt,
          expiresAtMs: expiresAt,
          memberIds: arrayUnion(req.requesterId),
          members: arrayUnion(memberEntry),
          currentCart: increment(req.contributionAmount || 0),
        });
      } else {
        await setDoc(groupRef, {
          orderId: req.orderId || "",
          creatorId: req.creatorId || req.ownerId,
          ownerId: req.ownerId || req.creatorId,
          platform: req.platform || "",
          status: "active",
          activeGroupStartedAt: startedAt,
          activeGroupExpiresAt: expiresAt,
          expiresAtMs: expiresAt,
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
  }

  await createNotification({
    recipientId: req.requesterId,
    title: decision === "accepted" ? "Request accepted" : "Request declined",
    body:
      decision === "accepted"
        ? `You were accepted into the ${req.platform || ""} group.`
        : `Your request for ${req.platform || "this"} order was declined.`,
    type: decision === "accepted" ? "accepted" : "rejected",
  });
}
