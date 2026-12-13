import {
  arrayUnion,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import { validateRatingsSubmission } from "./ratingValidation";

const RATING_LOCAL_PREFIX = "onm_rated_";
const ratingCache = new Map();

export function hasLocalRatedGroup(groupId, uid) {
  if (!groupId || !uid) return false;
  try {
    return localStorage.getItem(`${RATING_LOCAL_PREFIX}${groupId}_${uid}`) === "1";
  } catch {
    return false;
  }
}

export function markLocalRatedGroup(groupId, uid) {
  if (!groupId || !uid) return;
  try {
    localStorage.setItem(`${RATING_LOCAL_PREFIX}${groupId}_${uid}`, "1");
  } catch {
    // Ignore storage quota errors
  }
}

export function isGroupRatedByUser(group, uid) {
  if (!group?.id || !uid) return true;
  if (Array.isArray(group.ratedByUids) && group.ratedByUids.includes(uid)) {
    return true;
  }
  return hasLocalRatedGroup(group.id, uid);
}

function computeSummaryFromDocs(docs) {
  let ratingSum = 0;
  let ratingCount = 0;
  docs.forEach((d) => {
    const s = Number(d.data()?.stars);
    if (Number.isFinite(s) && s >= 1 && s <= 5) {
      ratingSum += s;
      ratingCount += 1;
    }
  });
  const averageRating =
    ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : 5.0;
  return { averageRating, ratingCount, ratingSum };
}

/**
 * Fetches aggregate rating stats for a user from the `ratings` collection.
 * Defaults to { averageRating: 5.0, ratingCount: 0, ratingSum: 0 } when unrated.
 */
export async function fetchUserRatingSummary(uid) {
  if (!uid) return { averageRating: 5.0, ratingCount: 0, ratingSum: 0 };
  if (ratingCache.has(uid)) {
    return ratingCache.get(uid);
  }
  try {
    const q = query(
      collection(db, "ratings"),
      where("reviewedUserId", "==", uid)
    );
    const snap = await getDocs(q);
    const summary = computeSummaryFromDocs(snap.docs);
    ratingCache.set(uid, summary);
    return summary;
  } catch {
    return { averageRating: 5.0, ratingCount: 0, ratingSum: 0 };
  }
}

export function subscribeUserRatingSummary(uid, callback) {
  if (!uid) {
    callback({ averageRating: 5.0, ratingCount: 0, ratingSum: 0 });
    return () => {};
  }
  const q = query(
    collection(db, "ratings"),
    where("reviewedUserId", "==", uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const summary = computeSummaryFromDocs(snap.docs);
      ratingCache.set(uid, summary);
      callback(summary);
    },
    () => {
      callback({ averageRating: 5.0, ratingCount: 0, ratingSum: 0 });
    }
  );
}

export async function submitGroupRatings({
  group,
  fromUserId,
  ratingsByUser,
}) {
  if (!group?.id || !fromUserId) {
    throw new Error("Missing group or user.");
  }

  const hostUid = group.creatorId || group.ownerId || "";
  const isHost = hostUid === fromUserId;

  const validation = validateRatingsSubmission({
    fromUserId,
    isHost,
    hostUid,
    ratingsByUser,
  });
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const nowMs = Date.now();
  await Promise.all(
    validation.entries.map(async (entry) => {
      const ratingId = `${group.id}_${fromUserId}_${entry.toUserId}`;
      await setDoc(doc(db, "ratings", ratingId), {
        groupId: group.id,
        fromUserId,
        toUserId: entry.toUserId,
        reviewerId: fromUserId,
        reviewedUserId: entry.toUserId,
        stars: entry.stars,
        reason: entry.reason,
        createdAtMs: nowMs,
        createdAt: serverTimestamp(),
      });
      ratingCache.delete(entry.toUserId);
    })
  );

  await updateDoc(doc(db, "groups", group.id), {
    ratedByUids: arrayUnion(fromUserId),
  });
  markLocalRatedGroup(group.id, fromUserId);
}

export async function skipGroupRatings({ groupId, userId }) {
  if (!groupId || !userId) return;
  await updateDoc(doc(db, "groups", groupId), {
    ratedByUids: arrayUnion(userId),
  });
  markLocalRatedGroup(groupId, userId);
}
