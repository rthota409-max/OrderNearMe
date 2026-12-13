import {
  arrayRemove,
  collection,
  doc,
  getDoc,
  increment,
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
  formatPlatformName,
  formatScheduledDateTime,
  isScheduledOrder,
  MAX_EXTENSIONS,
} from "../constants/platforms";
import { validateOrderInput } from "./orderValidation";
import { createNotification } from "./notificationService";
import { sendSystemGroupMessage } from "./groupService";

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
    scheduledAt,
    platform,
    myAmount,
    targetCart,
    maxCap,
    waitMinutes,
    deliveryFee,
    note,
  } = validation.normalized;
  const nowMs = Date.now();
  const expiresAtMs =
    orderType === "scheduled" && typeof scheduledAt === "number"
      ? scheduledAt
      : nowMs + waitMinutes * 60 * 1000;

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
    scheduledAt: orderType === "scheduled" ? scheduledAt : null,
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
    scheduledAt: orderType === "scheduled" ? scheduledAt : null,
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
    const groupRef = doc(db, "groups", groupId);
    const groupSnap = await getDoc(groupRef);
    await updateDoc(groupRef, {
      status: "closed",
      closedAtMs: nowMs,
    });

    // Notify non-host members to rate the group
    if (groupSnap.exists()) {
      const gData = groupSnap.data();
      const hostId = gData.creatorId || gData.ownerId || "";
      const hostName = gData.creatorName || "Host";
      const platformName = formatPlatformName(gData.platform);
      const nonHostIds = (gData.memberIds || []).filter(
        (uid) => uid && uid !== hostId
      );
      await Promise.all(
        nonHostIds.map((recipientId) =>
          createNotification({
            recipientId,
            senderId: hostId,
            title: "Order completed · Rate your group",
            body: `Tap to rate ${hostName} for your ${platformName} order.`,
            type: "rate_prompt",
            tag: `rate-${groupId}`,
            deepLink: "/?tab=rooms",
          })
        )
      );
    }
  }
}

export async function closeAndFormGroup({
  orderId,
  groupId,
  memberCount,
  allowScheduledExpiry = false,
}) {
  const nowMs = Date.now();

  let orderData = null;
  let resolvedMemberCount = Number(memberCount || 0);
  if (orderId) {
    try {
      const snap = await getDoc(doc(db, "orders", orderId));
      if (snap.exists()) {
        orderData = snap.data();
        if (resolvedMemberCount < 2) {
          resolvedMemberCount = Number(orderData.memberCount || 1);
        }
      }
    } catch {
      // Fall back to passed memberCount
    }
  }

  if (
    orderData &&
    isScheduledOrder(orderData) &&
    resolvedMemberCount >= 2 &&
    nowMs < orderData.scheduledAt &&
    !allowScheduledExpiry
  ) {
    throw new Error(
      `Scheduled for ${formatScheduledDateTime(orderData.scheduledAt)} — cannot close or lock early with 2+ members.`
    );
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

    const platformName = formatPlatformName(orderData?.platform);
    const totalCart =
      orderData?.acceptedCartValue ?? orderData?.currentCart ?? orderData?.myAmount ?? 0;
    const hostName = orderData?.creatorName || "Host";

    await sendSystemGroupMessage({
      groupId,
      type: "group_welcome",
      billData: {
        platformName,
        hostName,
        totalCart,
        memberCount: resolvedMemberCount,
        durationMinutes: 30,
      },
      text: `Group locked & active! ${platformName} order hosted by ${hostName} · ${resolvedMemberCount} members · Total Cart ₹${totalCart} · 30-minute active window started.`,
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

export async function cancelOrderWithNotifications({
  order,
  pendingRequests = [],
  reason = "",
  note = "",
  mode = "cancelled",
}) {
  if (!order?.id) return;
  const nowMs = Date.now();
  if (
    isScheduledOrder(order) &&
    (order.memberCount || 1) >= 2 &&
    nowMs < order.scheduledAt
  ) {
    throw new Error(
      `Scheduled for ${formatScheduledDateTime(order.scheduledAt)} — cannot cancel early with 2+ members.`
    );
  }
  const platformName = formatPlatformName(order.platform);
  const reasonLabel = [reason, note].filter(Boolean).join(" — ");
  const reasonSuffix = reasonLabel ? ` (Reason: ${reasonLabel})` : "";

  await updateDoc(doc(db, "orders", order.id), {
    status: mode,
    cancelReason: reasonLabel,
    closedAtMs: nowMs,
  });

  if (order.groupId) {
    await updateDoc(doc(db, "groups", order.groupId), {
      status: "closed",
      isSolo: (order.memberCount || 1) < 2,
      closedAtMs: nowMs,
    });
  }

  const acceptedIds = Array.isArray(order.acceptedRequesterIds)
    ? order.acceptedRequesterIds
    : [];
  const pendingIds = pendingRequests
    .filter((r) => r.orderId === order.id && r.status === "pending")
    .map((r) => r.requesterId);
  const recipientIds = Array.from(new Set([...acceptedIds, ...pendingIds])).filter(
    (uid) => uid && uid !== order.creatorId
  );

  await Promise.all([
    ...recipientIds.map((recipientId) =>
      createNotification({
        recipientId,
        senderId: order.creatorId || order.ownerId || "",
        title: "Order cancelled by host",
        body: `${order.creatorName || "Host"} cancelled the ${platformName} order${reasonSuffix}.`,
        type: "order_cancelled",
        tag: `cancel-${order.id}`,
        deepLink: "/?tab=request",
      })
    ),
    ...pendingRequests
      .filter((r) => r.orderId === order.id && r.status === "pending")
      .map((r) =>
        updateDoc(doc(db, "joinRequests", r.id), {
          status: "expired",
          updatedAtMs: nowMs,
        })
      ),
  ]);
}

export async function removeAcceptedMember({ order, member }) {
  if (!order?.id || !member?.uid) return;
  const amount = Math.max(0, Number(member.amount) || 0);
  const platformName = formatPlatformName(order.platform);

  await updateDoc(doc(db, "orders", order.id), {
    acceptedRequesterIds: arrayRemove(member.uid),
    memberCount: increment(-1),
    participantCount: increment(-1),
    currentCart: increment(-amount),
    acceptedCartValue: increment(-amount),
  });

  if (order.groupId) {
    const groupRef = doc(db, "groups", order.groupId);
    const groupSnap = await getDoc(groupRef);
    if (groupSnap.exists()) {
      const existing = groupSnap.data();
      const nextMembers = (existing.members || []).filter(
        (m) => m.uid !== member.uid
      );
      const nextMemberIds = (existing.memberIds || []).filter(
        (uid) => uid !== member.uid
      );
      const groupUpdate = {
        members: nextMembers,
        memberIds: nextMemberIds,
        currentCart: increment(-amount),
      };
      if (nextMemberIds.length < 2) {
        groupUpdate.activeGroupExpiresAt = null;
      }
      await updateDoc(groupRef, groupUpdate);
    }
  }

  await createNotification({
    recipientId: member.uid,
    senderId: order.creatorId || order.ownerId || "",
    title: "Removed from order",
    body: `You were removed from ${order.creatorName || "the host"}'s ${platformName} order.`,
    type: "removed",
    tag: `removed-${order.id}`,
    deepLink: "/?tab=request",
  });
}

export async function leaveOrderAsJoiner({
  order,
  user,
  profile,
  myAmount = 0,
  myAcceptedRequest = null,
}) {
  if (!order?.id || !user?.uid) return;
  const amount = Math.max(0, Number(myAmount) || 0);
  const platformName = formatPlatformName(order.platform);
  const userName = profile?.name || user.displayName || "A member";

  await updateDoc(doc(db, "orders", order.id), {
    acceptedRequesterIds: arrayRemove(user.uid),
    memberCount: increment(-1),
    participantCount: increment(-1),
    currentCart: increment(-amount),
    acceptedCartValue: increment(-amount),
  });

  if (order.groupId) {
    const groupRef = doc(db, "groups", order.groupId);
    const groupSnap = await getDoc(groupRef);
    if (groupSnap.exists()) {
      const existing = groupSnap.data();
      const nextMembers = (existing.members || []).filter(
        (m) => m.uid !== user.uid
      );
      const nextMemberIds = (existing.memberIds || []).filter(
        (uid) => uid !== user.uid
      );
      const groupUpdate = {
        members: nextMembers,
        memberIds: nextMemberIds,
        currentCart: increment(-amount),
      };
      if (nextMemberIds.length < 2) {
        groupUpdate.activeGroupExpiresAt = null;
      }
      await updateDoc(groupRef, groupUpdate);
    }
  }

  if (myAcceptedRequest?.id) {
    await updateDoc(doc(db, "joinRequests", myAcceptedRequest.id), {
      status: "left",
      updatedAtMs: Date.now(),
    });
  }

  const currentTotal =
    order.acceptedCartValue ?? order.currentCart ?? order.myAmount ?? 0;
  const remainingCart = Math.max(0, currentTotal - amount);

  await createNotification({
    recipientId: order.ownerId || order.creatorId,
    senderId: user.uid,
    title: `Member left your order (-₹${amount})`,
    body: `${userName} left your ${platformName} order. Current cart: ₹${remainingCart}.`,
    type: "member_left",
    tag: `left-${order.id}`,
    deepLink: "/?tab=request",
  });
}

export async function handleOrderTimerExpiry({ order, pendingRequests = [] }) {
  if (!order?.id) return { formedGroup: false };
  const nowMs = Date.now();
  const memberCount = order.memberCount || 1;
  const platformName = formatPlatformName(order.platform);
  const orderPending = pendingRequests.filter(
    (r) => r.orderId === order.id && r.status === "pending"
  );

  if (memberCount >= 2) {
    const result = await closeAndFormGroup({
      orderId: order.id,
      groupId: order.groupId,
      memberCount,
      allowScheduledExpiry: true,
    });
    const acceptedIds = Array.isArray(order.acceptedRequesterIds)
      ? order.acceptedRequesterIds
      : [];
    const hostUid = order.creatorId || order.ownerId;
    const isSched = isScheduledOrder(order);
    const lockTargets = isSched
      ? Array.from(new Set([hostUid, ...acceptedIds].filter(Boolean)))
      : acceptedIds;

    await Promise.all([
      ...lockTargets.map((uid) =>
        createNotification({
          recipientId: uid,
          title: isSched
            ? `It's time! ${platformName} order ready`
            : "Group locked & active",
          body: isSched
            ? `It's time! Your scheduled ${platformName} order is ready to place.`
            : `Wait timer ended — your ${platformName} group is now locked for 30 minutes.`,
          type: isSched ? "scheduled_ready" : "group_locked",
          tag: isSched ? `sched-ready-${order.id}` : `locked-${order.id}`,
          deepLink: order.groupId ? `/?room=${order.groupId}` : "/?tab=rooms",
          groupId: order.groupId || "",
        })
      ),
      ...orderPending.map(async (r) => {
        await updateDoc(doc(db, "joinRequests", r.id), {
          status: "expired",
          updatedAtMs: nowMs,
        });
        await createNotification({
          recipientId: r.requesterId,
          title: "Order expired",
          body: `The ${platformName} order timer expired before your request was accepted.`,
          type: "order_expired",
        });
      }),
    ]);
    return result;
  }

  await cancelOrOrderAlone({
    orderId: order.id,
    groupId: order.groupId,
    reason: "expired",
  });
  await Promise.all([
    createNotification({
      recipientId: order.creatorId || order.ownerId,
      title: "Order expired",
      body: `Your ${platformName} order expired with no accepted members.`,
      type: "order_expired",
    }),
    ...orderPending.map(async (r) => {
      await updateDoc(doc(db, "joinRequests", r.id), {
        status: "expired",
        updatedAtMs: nowMs,
      });
      await createNotification({
        recipientId: r.requesterId,
        title: "Order expired",
        body: `The ${platformName} order you requested to join has expired.`,
        type: "order_expired",
      });
    }),
  ]);
  return { formedGroup: false };
}
