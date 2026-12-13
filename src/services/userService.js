import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { GENDER_OPTIONS, validateProfileInput } from "./profileValidation";

export { GENDER_OPTIONS, validateProfileInput };

const CACHE_PREFIX = "onm_v2_profile_";
const genderMemoryCache = new Map();

export async function fetchUserGender(uid) {
  if (!uid) return "";
  if (genderMemoryCache.has(uid)) {
    return genderMemoryCache.get(uid);
  }
  try {
    const snap = await getDoc(doc(db, "users", uid));
    const gender = snap.exists() ? snap.data()?.gender || "" : "";
    genderMemoryCache.set(uid, gender);
    return gender;
  } catch {
    return "";
  }
}

export function getCachedProfile(uid) {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedProfile(uid, profile) {
  if (!uid || !profile) return;
  try {
    localStorage.setItem(`${CACHE_PREFIX}${uid}`, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedProfile(uid) {
  if (!uid) return;
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${uid}`);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Fetches the unique profile tied to a Google Account UID (`users/{uid}`).
 */
export async function fetchUserProfile(uid) {
  if (!uid) return null;
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) return null;

  const data = snap.data();
  const profile = {
    uid,
    email: data.email || "",
    photoURL: data.photoURL || "",
    name: data.name || "",
    age: data.age ?? "",
    gender: data.gender || "",
    address: data.address || "",
    upiId: data.upiId || "",
    notificationsEnabled: data.notificationsEnabled !== false,
    nearbyAlertsEnabled: data.nearbyAlertsEnabled !== false,
    isBlocked: Boolean(data.isBlocked),
    blockedReason: data.blockedReason || "",
    profileCompleted: Boolean(data.profileCompleted),
  };

  if (profile.profileCompleted) {
    setCachedProfile(uid, profile);
  }
  return profile;
}

export function subscribeUserProfile(uid, callback) {
  if (!uid) return () => {};
  return onSnapshot(
    doc(db, "users", uid),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      const data = snap.data();
      const profile = {
        uid,
        email: data.email || "",
        photoURL: data.photoURL || "",
        name: data.name || "",
        age: data.age ?? "",
        gender: data.gender || "",
        address: data.address || "",
        upiId: data.upiId || "",
        notificationsEnabled: data.notificationsEnabled !== false,
        nearbyAlertsEnabled: data.nearbyAlertsEnabled !== false,
        isBlocked: Boolean(data.isBlocked),
        blockedReason: data.blockedReason || "",
        profileCompleted: Boolean(data.profileCompleted),
      };
      if (profile.profileCompleted) {
        setCachedProfile(uid, profile);
      }
      callback(profile);
    },
    () => {
      // Ignore transient listener errors
    }
  );
}

/**
 * Creates or updates the single unique profile document for this Google Account (`users/{uid}`).
 */
export async function saveUserProfile(user, input) {
  if (!user?.uid) {
    throw new Error("You must be signed in with Google.");
  }

  const validation = validateProfileInput(input);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { name, age, gender, address } = validation.normalized;
  const upiId = (input.upiId || "").trim().slice(0, 80);
  const userRef = doc(db, "users", user.uid);
  const existing = await getDoc(userRef);

  const payload = {
    uid: user.uid,
    email: user.email || "",
    photoURL: user.photoURL || "",
    name,
    age,
    gender,
    address,
    upiId,
    profileCompleted: true,
    updatedAt: serverTimestamp(),
  };

  if (!existing.exists()) {
    payload.createdAt = serverTimestamp();
  }

  await setDoc(userRef, payload, { merge: true });

  const savedProfile = {
    uid: user.uid,
    email: user.email || "",
    photoURL: user.photoURL || "",
    name,
    age,
    gender,
    address,
    upiId,
    profileCompleted: true,
  };

  setCachedProfile(user.uid, savedProfile);
  return savedProfile;
}
