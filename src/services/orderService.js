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
} from "firebase/firestore";
import { db } from "../firebase";
import {
  ACTIVE_GROUP_DURATION_MS,
  canFormGroup,
  EXTENSION_MS,
  MAX_EXTENSIONS,
} from "../constants/platforms";
import { validateOrderInput } from "./orderValidation";

export { validateOrderInput };

export function subscribeOrders(callback) {
  const q = query(collection(db, "orders"), orderBy("createdAtMs", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(orders);
    },
    (err) => {
      console.error("Orders listener error:", err);
      callback([]);
    }
  );
}

export async function createOrder({ user, profile, coords, input }) {
  if (!user?.uid) throw new Error("You must be signed in.");
  if (!coords || typeof coords.lat !== "number" || typeof coords.lng !== "number") {
    throw new Error("Location access is required to post a nearby order.");
  }

  const validation = validateOrderInput(input);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const {
    orderType,
    scheduledTime,
    platform,
    myAmount,
    targetCart,
    maxCap,
    waitMinutes,
    deliveryFee,
    note,
  } = validation.normalized;
  const nowMs = Date.now();
  const expiresAtMs = nowMs + waitMinutes * 60 * 1000;

  const orderRef = doc(collection(db, "orders"));
  const groupRef = doc(collection(db, "groups"));

  const orderPayload = {
    creatorId: user.uid,
    ownerId: user.uid,
    creatorName: profile?.name || user.displayName || "User",
    creatorAddress: profile?.address || "",
    hostGender: profile?.gender || "",
    orderType,
    scheduledTime,
    platform,
    myAmount,
    currentCart: myAmount,
    acceptedCartValue: myAmount,
    targetCart,
    maxCap,
    waitMinutes,
    deliveryFee,
    note,
    lat: coords.lat,
    lng: coords.lng,
    status: orderType === "scheduled" ? "scheduled" : "open",
    extensionCount: 0,
    memberCount: 1,
    participantCount: 1,
    pendingRequestCount: 0,
    acceptedRequesterIds: [],
    groupId: groupRef.id,
    createdAtMs: nowMs,
    expiresAtMs,
    createdAt: serverTimestamp(),
  };

  const groupPayload = {
    orderId: orderRef.id,
    creatorId: user.uid,
    ownerId: user.uid,
    creatorName: profile?.name || user.displayName || "User",
    orderType,
    scheduledTime,
    platform,
    deliveryFee,
    targetCart,
    maxCap,
    currentCart: myAmount,
    status: "active",
    memberIds: [user.uid],
    members: [
      {
        uid: user.uid,
        name: profile?.name || user.displayName || "User",
        address: profile?.address || "",
        amount: myAmount,
        role: "creator",
      },
    ],
    createdAtMs: nowMs,
    expiresAtMs,
    createdAt: serverTimestamp(),
  };

  await setDoc(orderRef, orderPayload);
  await setDoc(groupRef, groupPayload);

  return { orderId: orderRef.id, groupId: groupRef.id };
}

export async function closeOrderAndGroup({ orderId, groupId }) {
  const nowMs = Date.now();
  if (orderId) {
    await updateDoc(doc(db, "orders", orderId), {
      status: "closed",
      closedAtMs: nowMs,
    });
  }
  if (groupId) {
    await updateDoc(doc(db, "groups", groupId), {
      status: "closed",
      closedAtMs: nowMs,
    });
  }
}

export async function closeAndFormGroup({ orderId, groupId, memberCount }) {
  const nowMs = Date.now();

  let resolvedMemberCount = Number(memberCount || 0);
  if (orderId && resolvedMemberCount < 2) {
    try {
      const snap = await getDoc(doc(db, "orders", orderId));
      if (snap.exists()) {
        resolvedMemberCount = Number(snap.data().memberCount || 1);
      }
    } catch {
      // Fall back to passed memberCount
    }
  }

  if (!canFormGroup(resolvedMemberCount)) {
    if (orderId) {
      await updateDoc(doc(db, "orders", orderId), {
        status: "ordered_alone",
        closedAtMs: nowMs,
      });
    }
    if (groupId) {
      await updateDoc(doc(db, "groups", groupId), {
        status: "solo_closed",
        isSolo: true,
        closedAtMs: nowMs,
      });
    }
    return { formedGroup: false };
  }

  const groupFormedAt = Date.now();
  const activeGroupExpiresAt = groupFormedAt + ACTIVE_GROUP_DURATION_MS;

  if (orderId) {
    await updateDoc(doc(db, "orders", orderId), {
      status: "matched",
      lockedAtMs: groupFormedAt,
      groupFormedAt,
      activeGroupExpiresAt,
    });
  }
  if (groupId) {
    await updateDoc(doc(db, "groups", groupId), {
      status: "active",
      lockedAtMs: groupFormedAt,
      groupFormedAt,
      activeGroupExpiresAt,
      expiresAtMs: activeGroupExpiresAt,
    });
  }
  return { formedGroup: true };
}

export async function extendOrderTime(order) {
  if (!order?.id) throw new Error("Missing order.");
  const currentExt = order.extensionCount || 0;
  if (currentExt >= MAX_EXTENSIONS) {
    throw new Error(`Maximum ${MAX_EXTENSIONS} extensions reached.`);
  }

  const baseExpires = Math.max(Date.now(), order.expiresAtMs || Date.now());
  const nextExpires = baseExpires + EXTENSION_MS;

  await updateDoc(doc(db, "orders", order.id), {
    expiresAtMs: nextExpires,
    extensionCount: currentExt + 1,
  });

  if (order.groupId) {
    await updateDoc(doc(db, "groups", order.groupId), {
      expiresAtMs: nextExpires,
    });
  }
}

export async function cancelOrOrderAlone({ orderId, groupId, reason = "cancelled" }) {
  const nowMs = Date.now();
  if (orderId) {
    await updateDoc(doc(db, "orders", orderId), {
      status: reason,
      closedAtMs: nowMs,
    });
  }
  if (groupId) {
    await updateDoc(doc(db, "groups", groupId), {
      status: "solo_closed",
      isSolo: true,
      closedAtMs: nowMs,
    });
  }
}
