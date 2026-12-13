import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import { formatPlatformName } from "../constants/platforms";
import { createNotification } from "./notificationService";

const ADMIN_SESSION_KEY = "onm_admin_session";
export const ADMIN_AUTH_EMAIL = "rthota409@gmail.com";

export function verifyAdminCredentials(username, password) {
  const expectedUser = import.meta.env.VITE_ADMIN_USERNAME || "";
  const expectedPass = import.meta.env.VITE_ADMIN_PASSWORD || "";
  if (!expectedUser || !expectedPass) return false;
  return (
    String(username || "").trim() === expectedUser &&
    String(password || "") === expectedPass
  );
}

export function getAdminSession() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function setAdminSession(active) {
  try {
    if (active) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function fetchAllAdminData() {
  const [usersSnap, ratingsSnap, ordersSnap, groupsSnap] = await Promise.all([
    getDocs(collection(db, "users")),
    getDocs(collection(db, "ratings")),
    getDocs(query(collection(db, "orders"), orderBy("createdAtMs", "desc"))),
    getDocs(query(collection(db, "groups"), orderBy("createdAtMs", "desc"))),
  ]);

  const users = usersSnap.docs
    .map((d) => ({ id: d.id, uid: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

  const ratings = ratingsSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

  const orders = ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const groups = groupsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  return { users, ratings, orders, groups };
}

export async function adminCreateUser(data) {
  const ref = data.uid
    ? doc(db, "users", data.uid.trim())
    : doc(collection(db, "users"));
  const ratingVal = Number(data.averageRating);
  const avg = Number.isFinite(ratingVal) && ratingVal >= 1 && ratingVal <= 5 ? ratingVal : 5.0;

  await setDoc(ref, {
    uid: ref.id,
    name: String(data.name || "").trim(),
    email: String(data.email || "").trim(),
    gender: String(data.gender || "Male"),
    address: String(data.address || "").trim(),
    upiId: String(data.upiId || "").trim(),
    averageRating: avg,
    ratingCount: Number(data.ratingCount || 0),
    ratingSum: Number(data.ratingSum || 0),
    adminNotes: String(data.adminNotes || "").trim(),
    isBlocked: false,
    blockedReason: "",
    profileCompleted: true,
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function adminUpdateUser(uid, data) {
  if (!uid) throw new Error("Missing user ID.");
  const payload = {
    name: String(data.name || "").trim(),
    email: String(data.email || "").trim(),
    gender: String(data.gender || ""),
    address: String(data.address || "").trim(),
    upiId: String(data.upiId || "").trim(),
    adminNotes: String(data.adminNotes || "").trim(),
    updatedAt: serverTimestamp(),
  };
  if (data.averageRating !== "" && data.averageRating !== undefined) {
    const r = Number(data.averageRating);
    if (Number.isFinite(r) && r >= 0 && r <= 5) {
      payload.averageRating = Math.round(r * 10) / 10;
    }
  }
  await updateDoc(doc(db, "users", uid), payload);
}

export async function adminToggleBlockUser(uid, isBlocked, blockedReason = "") {
  if (!uid) throw new Error("Missing user ID.");
  await updateDoc(doc(db, "users", uid), {
    isBlocked: Boolean(isBlocked),
    blockedReason: isBlocked ? String(blockedReason || "").trim() : "",
    blockedAtMs: isBlocked ? Date.now() : null,
  });
}

export async function adminDeleteUser(uid, cleanupActive = true) {
  if (!uid) throw new Error("Missing user ID.");
  if (cleanupActive) {
    const [ordersSnap, reqsSnap] = await Promise.all([
      getDocs(query(collection(db, "orders"), where("creatorId", "==", uid))),
      getDocs(query(collection(db, "joinRequests"), where("requesterId", "==", uid))),
    ]);
    await Promise.all([
      ...ordersSnap.docs
        .filter((d) => ["open", "waiting", "scheduled"].includes(d.data().status))
        .map((d) =>
          updateDoc(doc(db, "orders", d.id), {
            status: "cancelled",
            closedAtMs: Date.now(),
          })
        ),
      ...reqsSnap.docs
        .filter((d) => d.data().status === "pending")
        .map((d) =>
          updateDoc(doc(db, "joinRequests", d.id), {
            status: "cancelled",
            updatedAtMs: Date.now(),
          })
        ),
    ]);
  }
  await deleteDoc(doc(db, "users", uid));
}

export async function recalculateUserRating(uid) {
  if (!uid) return;
  const snap = await getDocs(
    query(collection(db, "ratings"), where("reviewedUserId", "==", uid))
  );
  let ratingSum = 0;
  let ratingCount = 0;
  snap.docs.forEach((d) => {
    const s = Number(d.data()?.stars);
    if (Number.isFinite(s) && s >= 1 && s <= 5) {
      ratingSum += s;
      ratingCount += 1;
    }
  });
  const averageRating =
    ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : 5.0;

  await updateDoc(doc(db, "users", uid), {
    ratingSum,
    ratingCount,
    averageRating,
  }).catch(() => {});
}

export async function adminAddRating({
  fromUserId,
  toUserId,
  stars,
  reason = "",
  groupId = "",
}) {
  if (!fromUserId || !toUserId) throw new Error("Select both users.");
  if (fromUserId === toUserId) throw new Error("Cannot rate the same user.");
  const ref = doc(collection(db, "ratings"));
  await setDoc(ref, {
    groupId: String(groupId || "admin_manual").trim(),
    fromUserId,
    toUserId,
    reviewerId: fromUserId,
    reviewedUserId: toUserId,
    stars: Math.max(1, Math.min(5, Number(stars) || 5)),
    reason: String(reason || "").trim(),
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
  await recalculateUserRating(toUserId);
}

export async function adminUpdateRating(ratingId, toUserId, { stars, reason }) {
  if (!ratingId) throw new Error("Missing rating ID.");
  await updateDoc(doc(db, "ratings", ratingId), {
    stars: Math.max(1, Math.min(5, Number(stars) || 5)),
    reason: String(reason || "").trim(),
    updatedAtMs: Date.now(),
  });
  if (toUserId) {
    await recalculateUserRating(toUserId);
  }
}

export async function adminDeleteRating(ratingId, toUserId) {
  if (!ratingId) throw new Error("Missing rating ID.");
  await deleteDoc(doc(db, "ratings", ratingId));
  if (toUserId) {
    await recalculateUserRating(toUserId);
  }
}

export async function adminCreateOrder(data) {
  const orderRef = doc(collection(db, "orders"));
  const nowMs = Date.now();
  const waitMins = Number(data.waitMinutes || 15);
  const myAmount = Math.max(15, Number(data.myAmount) || 50);
  const targetCart = Math.max(myAmount + 1, Number(data.targetCart) || 199);

  await setDoc(orderRef, {
    creatorId: data.creatorId || "admin",
    ownerId: data.creatorId || "admin",
    creatorName: String(data.creatorName || "Host").trim(),
    creatorAddress: String(data.creatorAddress || "").trim(),
    platform: data.platform || "blinkit",
    orderType: data.orderType || "immediate",
    myAmount,
    currentCart: myAmount,
    acceptedCartValue: myAmount,
    targetCart,
    maxCap: data.maxCap ? Number(data.maxCap) : null,
    waitMinutes: waitMins,
    note: String(data.note || "").trim(),
    status: data.status || "open",
    extensionCount: 0,
    memberCount: 1,
    participantCount: 1,
    acceptedRequesterIds: [],
    lat: Number(data.lat) || 0,
    lng: Number(data.lng) || 0,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + waitMins * 60 * 1000,
    createdAt: serverTimestamp(),
  });
  return orderRef.id;
}

export async function adminUpdateOrder(orderId, data) {
  if (!orderId) throw new Error("Missing order ID.");
  await updateDoc(doc(db, "orders", orderId), {
    targetCart: Number(data.targetCart) || 199,
    currentCart: Number(data.currentCart) || 0,
    acceptedCartValue: Number(data.currentCart) || 0,
    status: String(data.status || "open"),
    maxCap: data.maxCap !== "" && data.maxCap !== null ? Number(data.maxCap) : null,
    note: String(data.note || "").trim(),
  });
}

export async function adminForceCloseOrder(order) {
  if (!order?.id) return;
  const nowMs = Date.now();
  await updateDoc(doc(db, "orders", order.id), {
    status: "cancelled",
    cancelReason: "Closed by Admin",
    closedAtMs: nowMs,
  });
  if (order.groupId) {
    await updateDoc(doc(db, "groups", order.groupId), {
      status: "closed",
      closedAtMs: nowMs,
    }).catch(() => {});
  }
  const platformName = formatPlatformName(order.platform);
  const recipients = Array.from(
    new Set([
      order.creatorId,
      ...(Array.isArray(order.acceptedRequesterIds) ? order.acceptedRequesterIds : []),
    ].filter(Boolean))
  );
  await Promise.all(
    recipients.map((uid) =>
      createNotification({
        recipientId: uid,
        title: "Order closed by Admin",
        body: `Your ${platformName} order was closed by an administrator.`,
        type: "order_cancelled",
        tag: `admin-close-${order.id}`,
        deepLink: "/?tab=request",
      })
    )
  );
}

export async function adminDeleteOrder(orderId) {
  if (!orderId) return;
  await deleteDoc(doc(db, "orders", orderId));
}

export async function adminFetchGroupMessages(groupId) {
  if (!groupId) return [];
  const snap = await getDocs(
    query(
      collection(db, "groups", groupId, "messages"),
      orderBy("createdAtMs", "asc")
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function adminDeleteGroupMessage(groupId, messageId) {
  if (!groupId || !messageId) return;
  await deleteDoc(doc(db, "groups", groupId, "messages", messageId));
}

export async function adminPostNotice(groupId, text) {
  if (!groupId || !text?.trim()) return;
  const msgRef = doc(collection(db, "groups", groupId, "messages"));
  await setDoc(msgRef, {
    senderId: "system",
    senderName: "ONM Admin",
    type: "admin_notice",
    text: text.trim(),
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function adminUpdateGroup(groupId, data) {
  if (!groupId) return;
  await updateDoc(doc(db, "groups", groupId), {
    status: String(data.status || "active"),
    currentCart: Number(data.currentCart) || 0,
    targetCart: Number(data.targetCart) || 0,
  });
}

export async function adminForceCloseGroup(groupId) {
  if (!groupId) return;
  await updateDoc(doc(db, "groups", groupId), {
    status: "closed",
    closedAtMs: Date.now(),
  });
}

export async function adminDeleteGroup(groupId) {
  if (!groupId) return;
  const msgsSnap = await getDocs(collection(db, "groups", groupId, "messages"));
  await Promise.all(
    msgsSnap.docs.map((d) =>
      deleteDoc(doc(db, "groups", groupId, "messages", d.id))
    )
  );
  await deleteDoc(doc(db, "groups", groupId));
}
