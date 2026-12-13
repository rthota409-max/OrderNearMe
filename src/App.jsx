import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import {
  ShoppingBag,
  Plus,
  Compass,
  Users,
  MessageSquare,
  CheckCircle2,
} from "lucide-react";
import { auth, googleProvider } from "./firebase";
import {
  fetchUserProfile,
  getCachedProfile,
  saveUserProfile,
  subscribeUserProfile,
} from "./services/userService";
import { getAdminSession, setAdminSession } from "./services/adminService";
import {
  cancelOrderWithNotifications,
  cancelOrOrderAlone,
  closeAndFormGroup,
  closeOrderAndGroup,
  createOrder,
  extendOrderTime,
  handleOrderTimerExpiry,
  leaveOrderAsJoiner,
  removeAcceptedMember,
  subscribeOrders,
} from "./services/orderService";
import {
  autoWithdrawOtherPendingRequests,
  respondToJoinRequest,
  sendJoinRequest,
  subscribeIncomingRequests,
  subscribeMyRequests,
  withdrawJoinRequest,
} from "./services/joinService";
import { subscribeMyGroups } from "./services/groupService";
import {
  createNotification,
  subscribeNotifications,
} from "./services/notificationService";
import {
  isGroupRatedByUser,
  skipGroupRatings,
  submitGroupRatings,
} from "./services/ratingService";
import {
  formatPlatformName,
  formatScheduledDateTime,
  getRemainingAmount,
  getTargetAmount,
  isBlockingActiveOrder,
  isGroupActive,
  isOrderActive,
  isScheduledInsideLastHour,
  isScheduledOrder,
} from "./constants/platforms";
import { isWithinRadius } from "./services/geo";
import {
  dismissNotificationPrompt,
  dispatchLocalOSNotification,
  enablePushNotifications,
  shouldPromptNotifications,
} from "./services/pushService";
import LoginView from "./components/LoginView";
import OnboardingView from "./components/OnboardingView";
import ProfileMenu from "./components/ProfileMenu";
import NotificationsMenu from "./components/NotificationsMenu";
import NotificationPermissionModal from "./components/NotificationPermissionModal";
import AdminDashboard from "./components/AdminDashboard";
import BlockedAccountView from "./components/BlockedAccountView";
import NearbyOrdersView from "./components/NearbyOrdersView";
import ExploreAppsView from "./components/ExploreAppsView";
import CreateOrderView from "./components/CreateOrderView";
import ActiveGroupView from "./components/ActiveGroupView";
import HistoryView from "./components/HistoryView";
import RateGroupModal from "./components/RateGroupModal";
import ErrorBoundary from "./components/ErrorBoundary";

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [activeTab, setActiveTab] = useState("request");
  const [showRoomChat, setShowRoomChat] = useState(true);
  const [manualRatingGroup, setManualRatingGroup] = useState(null);
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  const [adminMode, setAdminMode] = useState(() => getAdminSession());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const sessionStartMsRef = useRef(Date.now());

  const applyDeepLink = useCallback((urlOrSearch) => {
    try {
      const parsed = new URL(urlOrSearch, window.location.origin);
      const roomParam = parsed.searchParams.get("room");
      const tabParam = parsed.searchParams.get("tab");
      if (roomParam) {
        setActiveTab("rooms");
        setShowRoomChat(true);
      } else if (
        tabParam &&
        ["request", "create", "explore", "rooms"].includes(tabParam)
      ) {
        setActiveTab(tabParam);
      }
    } catch {
      // Ignore malformed deep link
    }
  }, []);

  useEffect(() => {
    if (window.location.search) {
      applyDeepLink(window.location.search);
      const url = new URL(window.location.href);
      if (url.searchParams.has("tab") || url.searchParams.has("room")) {
        url.searchParams.delete("tab");
        url.searchParams.delete("room");
        window.history.replaceState({}, "", url.pathname + url.search);
      }
    }
    const handleSwMessage = (event) => {
      if (event.data?.type === "NAVIGATE_DEEP_LINK" && event.data?.url) {
        applyDeepLink(event.data.url);
      }
    };
    navigator.serviceWorker?.addEventListener("message", handleSwMessage);
    return () => {
      navigator.serviceWorker?.removeEventListener("message", handleSwMessage);
    };
  }, [applyDeepLink]);

  const [orders, setOrders] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [locationState, setLocationState] = useState({
    status: "idle", // idle | requesting | granted | error
    coords: null,
    error: "",
  });

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationState({
        status: "error",
        coords: null,
        error: "Geolocation is not supported by your browser.",
      });
      return;
    }

    setLocationState((prev) => ({ ...prev, status: "requesting", error: "" }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationState({
          status: "granted",
          coords: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: Math.round(position.coords.accuracy || 0),
          },
          error: "",
        });
      },
      (geoErr) => {
        const message =
          geoErr.code === 1
            ? "Location permission denied. Enable location in browser settings."
            : "Unable to get your current location. Please try again.";
        setLocationState({
          status: "error",
          coords: null,
          error: message,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000,
      }
    );
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setError("");

      if (!firebaseUser) {
        setProfile(null);
        setProfileLoading(false);
        setAuthReady(true);
        return;
      }

      const cached = getCachedProfile(firebaseUser.uid);
      if (cached?.profileCompleted) {
        setProfile(cached);
        setAuthReady(true);
      } else {
        setProfileLoading(true);
      }

      try {
        const remoteProfile = await fetchUserProfile(firebaseUser.uid);
        if (remoteProfile) {
          setProfile(remoteProfile);
        } else if (!cached?.profileCompleted) {
          setProfile(null);
        }
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user && profile?.profileCompleted && locationState.status === "idle") {
      requestLocation();
    }
  }, [user, profile?.profileCompleted, locationState.status, requestLocation]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsubProfile = subscribeUserProfile(user.uid, (liveProfile) => {
      if (liveProfile) {
        setProfile(liveProfile);
      }
    });
    return () => unsubProfile();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid || !profile?.profileCompleted) {
      setOrders([]);
      setMyRequests([]);
      setIncomingRequests([]);
      setMyGroups([]);
      setNotifications([]);
      return;
    }

    const unsubOrders = subscribeOrders(setOrders);
    const unsubMyReq = subscribeMyRequests(user.uid, setMyRequests);
    const unsubIncoming = subscribeIncomingRequests(user.uid, setIncomingRequests);
    const unsubGroups = subscribeMyGroups(user.uid, setMyGroups);
    const unsubNotifs = subscribeNotifications(user.uid, setNotifications);

    return () => {
      unsubOrders();
      unsubMyReq();
      unsubIncoming();
      unsubGroups();
      unsubNotifs();
    };
  }, [user?.uid, profile?.profileCompleted]);

  // Keep reactive clock updated so 30-min group expiry hides the floating icon automatically
  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(interval);
  }, []);

  const activeGroup = useMemo(() => {
    return myGroups.find((g) => isGroupActive(g, nowMs)) || null;
  }, [myGroups, nowMs]);

  const autoPendingRatingGroup = useMemo(() => {
    if (!user?.uid) return null;
    return (
      myGroups.find(
        (g) =>
          !g.isSolo &&
          (g.memberIds?.length || 0) >= 2 &&
          (g.status === "closed" || g.status === "completed") &&
          !isGroupRatedByUser(g, user.uid)
      ) || null
    );
  }, [myGroups, user?.uid]);

  const ratingModalGroup = manualRatingGroup || autoPendingRatingGroup;

  // Schedule exact timeout at activeGroupExpiresAt for instant auto-hide without page reload
  useEffect(() => {
    if (!activeGroup) return;
    const expiry =
      typeof activeGroup.activeGroupExpiresAt === "number"
        ? activeGroup.activeGroupExpiresAt
        : activeGroup.expiresAtMs;
    if (typeof expiry !== "number") return;

    const remainingMs = expiry - Date.now();
    if (remainingMs <= 0) {
      setNowMs(Date.now());
      return;
    }

    const timeout = setTimeout(() => {
      setNowMs(Date.now() + 1);
    }, Math.min(remainingMs + 50, 2147483647));

    return () => clearTimeout(timeout);
  }, [activeGroup]);

  const myActiveOrder = useMemo(() => {
    if (!user?.uid) return null;
    return (
      orders.find(
        (o) =>
          (o.creatorId === user.uid || o.ownerId === user.uid) &&
          isBlockingActiveOrder(o, nowMs)
      ) || null
    );
  }, [orders, user?.uid, nowMs]);

  const hasActiveOrderOrGroup = Boolean(myActiveOrder) || Boolean(activeGroup);

  const pendingMyRequests = useMemo(() => {
    return myRequests.filter((r) => r.status === "pending");
  }, [myRequests]);

  const hasPendingRequests = pendingMyRequests.length > 0;

  // Users already accepted into any active order (used to hide their stale requests from other hosts immediately)
  const busyRequesterIds = useMemo(() => {
    const set = new Set();
    for (const o of orders) {
      if (isOrderActive(o, nowMs) && Array.isArray(o.acceptedRequesterIds)) {
        for (const uid of o.acceptedRequesterIds) {
          set.add(uid);
        }
      }
    }
    return set;
  }, [orders, nowMs]);

  const visibleIncomingRequests = useMemo(() => {
    return incomingRequests.filter(
      (r) => r.status === "pending" && !busyRequesterIds.has(r.requesterId)
    );
  }, [incomingRequests, busyRequesterIds]);

  const visibleMyRequests = useMemo(() => {
    return activeGroup ? [] : myRequests;
  }, [activeGroup, myRequests]);

  // Auto-withdraw all other pending requests when this requester is accepted into a group
  useEffect(() => {
    if (!user?.uid || !activeGroup?.orderId) return;
    const hasOthers = pendingMyRequests.some(
      (r) => r.orderId !== activeGroup.orderId
    );
    if (hasOthers) {
      autoWithdrawOtherPendingRequests(user.uid, activeGroup.orderId);
    }
  }, [user?.uid, activeGroup?.orderId, pendingMyRequests]);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setError("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code !== "auth/popup-closed-by-user") {
        setError(err?.message || "Google sign-in failed. Please try again.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (input) => {
    if (!user) return;
    setSavingProfile(true);
    setError("");
    try {
      const saved = await saveUserProfile(user, input);
      setProfile(saved);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setProfile(null);
      setLocationState({ status: "idle", coords: null, error: "" });
      setActiveTab("request");
    } catch (err) {
      setError(err?.message || "Could not sign out.");
    }
  };

  const handleCreateOrder = async (input) => {
    if (profile?.isBlocked) {
      throw new Error("Your account is suspended.");
    }
    if (hasActiveOrderOrGroup || hasPendingRequests) {
      throw new Error(
        "Withdraw your pending requests or close your active order before creating a new one."
      );
    }
    await createOrder({
      user,
      profile,
      coords: locationState.coords,
      input,
    });
    setActiveTab("request");
  };

  const handleSendJoinRequest = async ({ order, input }) => {
    if (profile?.isBlocked) {
      const msg = "Your account is suspended.";
      showToast(msg);
      throw new Error(msg);
    }
    if (hasActiveOrderOrGroup) {
      const msg = "You are already in an active order or group.";
      showToast(msg);
      throw new Error(msg);
    }
    try {
      await sendJoinRequest({ user, profile, order, input });
    } catch (err) {
      if (err?.message) showToast(err.message);
      throw err;
    }
  };

  const seenNotifIdsRef = useRef(new Set());
  const seenNearbyOrderIdsRef = useRef(new Set());
  const lastNearbyAlertMsRef = useRef(0);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? "" : prev));
    }, 4000);
  }, []);

  // Post-login notification permission modal (never shown before login)
  useEffect(() => {
    if (
      user?.uid &&
      profile?.profileCompleted &&
      (locationState.status === "granted" || locationState.status === "error") &&
      shouldPromptNotifications(user.uid, profile)
    ) {
      setShowNotifPrompt(true);
    }
  }, [user?.uid, profile, locationState.status]);

  const handleAllowNotifications = async () => {
    if (!user?.uid) return;
    const res = await enablePushNotifications(user.uid);
    setShowNotifPrompt(false);
    if (res?.permission === "granted") {
      setProfile((prev) =>
        prev ? { ...prev, notificationsEnabled: true } : prev
      );
      showToast("Notifications enabled! You'll get live order and gate alerts.");
    }
  };

  const handleDismissNotifications = () => {
    if (user?.uid) {
      dismissNotificationPrompt(user.uid);
    }
    setShowNotifPrompt(false);
  };

  // Trigger real-time toast & OS notification whenever a new unread notification arrives
  useEffect(() => {
    if (!user?.uid) {
      seenNotifIdsRef.current = new Set();
      return;
    }

    const freshItems = notifications.filter(
      (n) =>
        !n.isRead &&
        !seenNotifIdsRef.current.has(n.id) &&
        (n.createdAtMs || 0) > sessionStartMsRef.current
    );
    for (const n of notifications) {
      seenNotifIdsRef.current.add(n.id);
    }

    for (const item of freshItems) {
      const isViewingSameChat =
        item.type === "chat_message" &&
        document.visibilityState === "visible" &&
        activeTab === "rooms" &&
        showRoomChat &&
        activeGroup?.id === item.groupId;

      if (isViewingSameChat) continue;

      if (item === freshItems[0]) {
        showToast(`${item.title}: ${item.body}`);
      }

      if (profile?.notificationsEnabled !== false) {
        dispatchLocalOSNotification({
          id: item.id,
          title: item.title,
          body: item.body,
          tag: item.tag || item.id,
          deepLink: item.deepLink || "/",
          requireInteraction: Boolean(item.requireInteraction),
        });
      }
    }
  }, [
    notifications,
    user?.uid,
    showToast,
    activeTab,
    showRoomChat,
    activeGroup?.id,
    profile?.notificationsEnabled,
  ]);

  // Trigger #12: Nearby 150m live order alert for opted-in users
  useEffect(() => {
    if (
      !user?.uid ||
      !profile?.profileCompleted ||
      !locationState.coords ||
      profile.notificationsEnabled === false ||
      profile.nearbyAlertsEnabled === false
    ) {
      return;
    }

    const now = Date.now();
    for (const order of orders) {
      if (seenNearbyOrderIdsRef.current.has(order.id)) continue;
      seenNearbyOrderIdsRef.current.add(order.id);

      if ((order.createdAtMs || 0) <= sessionStartMsRef.current) continue;
      const hostUid = order.hostId || order.creatorId || order.ownerId;
      if (!hostUid || hostUid === user.uid) continue;
      if (!isOrderActive(order, now)) continue;
      if (!isWithinRadius(order, locationState.coords, 150)) continue;
      if (now - lastNearbyAlertMsRef.current < 30000) continue;

      lastNearbyAlertMsRef.current = now;
      const pLabel = formatPlatformName(order.platform);
      const target = getTargetAmount(order);
      const remaining = getRemainingAmount(order);
      const mins = Math.max(
        1,
        Math.ceil(((order.expiresAtMs || 0) - now) / 60000)
      );
      const locationLabel = String(
        order.address || order.locationLabel || order.hostAddress || ""
      ).trim();

      const title = isScheduledOrder(order)
        ? `Scheduled ${pLabel} cart nearby!`
        : `Live ${pLabel} cart nearby!`;
      const body = isScheduledOrder(order)
        ? `Scheduled ${pLabel} cart (${formatScheduledDateTime(
            order.scheduledAt
          )}) · ₹${remaining} needed for ₹${target} target${
            locationLabel ? ` · ${locationLabel}` : ""
          }`
        : `₹${remaining} needed for ₹${target} target · ${mins}m left${
            locationLabel ? ` · ${locationLabel}` : ""
          }`;

      createNotification({
        docId: `nearby_${user.uid}_${order.id}`,
        recipientId: user.uid,
        senderId: hostUid,
        title,
        body,
        type: "nearby_order",
        tag: `nearby-${order.id}`,
        deepLink: "/?tab=request",
      });
    }
  }, [
    orders,
    user?.uid,
    profile?.profileCompleted,
    profile?.notificationsEnabled,
    profile?.nearbyAlertsEnabled,
    locationState.coords,
  ]);

  // Scheduled order last-1-hour window opens reminder (Host & opted-in nearby users)
  const seenSchedOpenIdsRef = useRef(new Set());
  useEffect(() => {
    if (!user?.uid || !profile?.profileCompleted) return;
    for (const order of orders) {
      if (!isOrderActive(order, nowMs) || order.status === "matched") continue;
      if (!isScheduledInsideLastHour(order, nowMs)) continue;
      if (seenSchedOpenIdsRef.current.has(order.id)) continue;

      const hostUid = order.hostId || order.creatorId || order.ownerId;
      const isHost = hostUid === user.uid;
      if (!isHost) {
        if (
          profile.notificationsEnabled === false ||
          profile.nearbyAlertsEnabled === false ||
          !locationState.coords ||
          !isWithinRadius(order, locationState.coords, 150)
        ) {
          continue;
        }
      }

      seenSchedOpenIdsRef.current.add(order.id);
      const pLabel = formatPlatformName(order.platform);
      const whenStr = formatScheduledDateTime(order.scheduledAt);
      const target = getTargetAmount(order);
      const remaining = getRemainingAmount(order);
      const locationLabel = String(
        order.address || order.locationLabel || order.hostAddress || ""
      ).trim();

      createNotification({
        docId: `sched_open_${user.uid}_${order.id}`,
        recipientId: user.uid,
        title: `Scheduled ${pLabel} order is now open for requests · 1h left`,
        body: isHost
          ? `Scheduled for ${whenStr} · Nearby users within 150m can now request to join.`
          : `₹${remaining} needed for ₹${target} target (${whenStr})${
              locationLabel ? ` · ${locationLabel}` : ""
            }`,
        type: "scheduled_open",
        tag: `sched-open-${order.id}`,
        deepLink: "/?tab=request",
      });
    }
  }, [
    orders,
    nowMs,
    user?.uid,
    profile?.profileCompleted,
    profile?.notificationsEnabled,
    profile?.nearbyAlertsEnabled,
    locationState.coords,
  ]);

  const handleCloseAndFormGroup = async ({ orderId, groupId, memberCount }) => {
    const result = await closeAndFormGroup({ orderId, groupId, memberCount });
    if (result?.formedGroup) {
      setShowRoomChat(true);
      setActiveTab("rooms");
    } else {
      showToast("No other members joined. Order closed — you can order alone.");
    }
  };

  const handleOrderAlone = async ({ orderId, groupId, reason }) => {
    await cancelOrOrderAlone({ orderId, groupId, reason });
    if (reason === "ordered_alone") {
      showToast("Order closed — you can order alone.");
    }
  };

  const handleCancelOrder = async (params) => {
    await cancelOrderWithNotifications(params);
    showToast("Order cancelled.");
  };

  const handleLeaveOrder = async ({ order, myAmount, myAcceptedRequest }) => {
    await leaveOrderAsJoiner({
      order,
      user,
      profile,
      myAmount,
      myAcceptedRequest,
    });
    showToast("You left the order.");
  };

  const handleOrderExpired = useCallback(
    async ({ order, pendingRequests }) => {
      const res = await handleOrderTimerExpiry({ order, pendingRequests });
      if (res?.formedGroup) {
        showToast("Wait timer ended — group locked for 30 minutes!");
      } else {
        showToast("Order wait timer expired.");
      }
    },
    [showToast]
  );

  const handleSubmitRatings = async ({ group, ratingsByUser }) => {
    await submitGroupRatings({
      group,
      fromUserId: user.uid,
      ratingsByUser,
    });
    setManualRatingGroup(null);
    showToast("Thanks for rating your group!");
  };

  const handleSkipRatings = async ({ groupId }) => {
    await skipGroupRatings({ groupId, userId: user.uid });
    setManualRatingGroup(null);
  };

  if (adminMode) {
    return (
      <AdminDashboard
        firebaseUser={user}
        onLogOut={() => {
          setAdminSession(false);
          setAdminMode(false);
        }}
      />
    );
  }

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[#475569]">
        <div className="flex items-center gap-3 text-sm">
          <div className="w-5 h-5 rounded-full border-2 border-[#1A73E8] border-t-transparent animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        onSignIn={handleGoogleSignIn}
        loading={authLoading}
        error={error}
        onAdminLogin={() => {
          setAdminSession(true);
          setAdminMode(true);
        }}
      />
    );
  }

  if (profile?.isBlocked) {
    return (
      <BlockedAccountView
        blockedReason={profile.blockedReason}
        onSignOut={handleSignOut}
      />
    );
  }

  if (!profile?.profileCompleted) {
    return (
      <OnboardingView
        user={user}
        locationState={locationState}
        onRequestLocation={requestLocation}
        onSaveProfile={handleSaveProfile}
        onSignOut={handleSignOut}
        saving={savingProfile}
        error={error}
      />
    );
  }

  const showFloatingActiveGroup = Boolean(
    activeGroup && !(activeTab === "rooms" && showRoomChat)
  );

  return (
    <div
      className={`min-h-screen flex flex-col text-[#0F172A] ${
        showFloatingActiveGroup ? "pb-40" : "pb-28"
      }`}
    >
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between bg-white/75 backdrop-blur-lg border-b border-slate-200/70">
        <div className="max-w-2xl w-full mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1A73E8] shadow-sm flex items-center justify-center text-white font-semibold text-xs tracking-tight shrink-0">
              ONM
            </div>
            <div className="min-w-0">
              <p className="text-[17px] font-semibold tracking-tight leading-tight text-[#0F172A]">
                OrderNearMe
              </p>
              <p className="text-[11px] text-[#475569] truncate max-w-[160px] sm:max-w-[260px]">
                {profile.address}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationsMenu
              notifications={notifications}
              userUid={user.uid}
              onNavigateDeepLink={applyDeepLink}
            />
            <ProfileMenu
              user={user}
              profile={profile}
              locationState={locationState}
              onRequestLocation={requestLocation}
              onSaveProfile={handleSaveProfile}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-5 space-y-4">
        {/* REQUEST TAB (Nearby Orders Feed + 150m Header) */}
        {activeTab === "request" && (
          <div className="space-y-4">
            {/* Nearby Orders Near You Banner */}
            <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  {locationState.status === "granted" && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16A34A] opacity-60" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                      locationState.status === "granted"
                        ? "bg-[#16A34A]"
                        : "bg-[#DC2626]"
                    }`}
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#0F172A] truncate">
                    Nearby Orders Near You
                  </p>
                  <p className="text-[11px] text-[#475569] truncate">
                    {locationState.status === "granted"
                      ? "Showing only orders within 150m of your GPS location"
                      : locationState.status === "requesting"
                      ? "Requesting GPS location..."
                      : "Allow location to see orders within 150m"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={requestLocation}
                className="shrink-0 px-3 py-1 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[11px] font-semibold hover:bg-[#d2e3fc] outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                150m Near Only
              </button>
            </div>

            <NearbyOrdersView
              user={user}
              locationState={locationState}
              onRequestLocation={requestLocation}
              orders={orders}
              myGroups={myGroups}
              myRequests={visibleMyRequests}
              incomingRequests={visibleIncomingRequests}
              hasActiveGroup={hasActiveOrderOrGroup}
              onSendJoinRequest={handleSendJoinRequest}
              onWithdrawRequest={withdrawJoinRequest}
              onRespondRequest={respondToJoinRequest}
              onCloseAndFormGroup={handleCloseAndFormGroup}
              onExtendTime={extendOrderTime}
              onOrderAlone={handleOrderAlone}
              onCancelOrder={handleCancelOrder}
              onRemoveMember={removeAcceptedMember}
              onLeaveOrder={handleLeaveOrder}
              onOrderExpired={handleOrderExpired}
              onGoToCreate={() => setActiveTab("create")}
              onGoToGroup={() => {
                setShowRoomChat(true);
                setActiveTab("rooms");
              }}
            />
          </div>
        )}

        {/* CREATE TAB */}
        {activeTab === "create" && (
          <CreateOrderView
            locationState={locationState}
            onRequestLocation={requestLocation}
            hasActiveGroup={hasActiveOrderOrGroup}
            hasPendingRequests={hasPendingRequests}
            onCreateOrder={handleCreateOrder}
            onGoToGroup={() => setActiveTab(activeGroup ? "rooms" : "request")}
            onClose={() => setActiveTab("request")}
          />
        )}

        {/* EXPLORE TAB (Quick-Launch Delivery Apps Directory) */}
        {activeTab === "explore" && <ExploreAppsView />}

        {/* ROOMS TAB (Active Group Chat or Rooms List + Previous Groups History) */}
        {activeTab === "rooms" && (
          <ErrorBoundary onReset={() => setShowRoomChat(false)}>
            <div className="space-y-6">
            {activeGroup && showRoomChat ? (
              <ActiveGroupView
                user={user}
                profile={profile}
                activeGroup={activeGroup}
                incomingRequests={visibleIncomingRequests}
                onRespondRequest={respondToJoinRequest}
                onLockGroup={handleCloseAndFormGroup}
                onCloseGroup={closeOrderAndGroup}
                onBack={() => setShowRoomChat(false)}
                onGoToNearby={() => setActiveTab("request")}
                onGoToCreate={() => setActiveTab("create")}
              />
            ) : (
              <>
                {activeGroup ? (
                  <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                        <p className="text-sm font-semibold capitalize text-[#0F172A] truncate">
                          {activeGroup.platform} Active Group
                        </p>
                      </div>
                      <p className="text-xs text-[#475569] mt-0.5">
                        Cart: ₹{activeGroup.currentCart || 0} ·{" "}
                        {(activeGroup.members || []).length || 1} members
                        {activeGroup.orderStage ? ` · ${activeGroup.orderStage}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowRoomChat(true)}
                      className="h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                    >
                      Open chat
                    </button>
                  </div>
                ) : (
                  <ActiveGroupView
                    user={user}
                    profile={profile}
                    activeGroup={null}
                    incomingRequests={visibleIncomingRequests}
                    onRespondRequest={respondToJoinRequest}
                    onCloseGroup={closeOrderAndGroup}
                    onGoToNearby={() => setActiveTab("request")}
                    onGoToCreate={() => setActiveTab("create")}
                  />
                )}
                <HistoryView
                  user={user}
                  groups={myGroups}
                  onRateGroup={(grp) => setManualRatingGroup(grp)}
                />
              </>
            )}
            </div>
          </ErrorBoundary>
        )}
      </main>

      {/* Post-Login Notification Permission Modal */}
      {showNotifPrompt && (
        <NotificationPermissionModal
          onAllow={handleAllowNotifications}
          onDismiss={handleDismissNotifications}
        />
      )}

      {/* Post-Order Group Rating Modal */}
      {ratingModalGroup && (
        <RateGroupModal
          group={ratingModalGroup}
          user={user}
          onSubmitRatings={handleSubmitRatings}
          onSkipRatings={handleSkipRatings}
          onClose={() => setManualRatingGroup(null)}
        />
      )}

      {/* Top-Center Frosted Glass Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] rounded-full border border-slate-200/80 bg-white/95 backdrop-blur-xl text-[#0F172A] px-4 py-2.5 text-xs font-medium shadow-[0_8px_28px_rgba(15,23,42,0.12)] flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      {/* Floating Active Group Icon (bottom-right, above Floating Dock) */}
      {showFloatingActiveGroup && (
        <button
          type="button"
          onClick={() => {
            setShowRoomChat(true);
            setActiveTab("rooms");
          }}
          aria-label="Open active group chat"
          title="Open active group chat"
          className="fixed bottom-24 right-4 sm:right-6 z-40 h-11 px-4 rounded-full border border-blue-100 bg-white/95 backdrop-blur-md hover:bg-[#E8F0FE] text-[#0F172A] shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16A34A] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#16A34A]" />
          </span>
          <MessageSquare className="w-4 h-4 text-[#1A73E8]" />
          <span className="text-xs font-semibold text-[#1967D2]">Active Order</span>
        </button>
      )}

      {/* Centered Floating Frosted-Glass Bottom Nav Dock */}
      <nav className="fixed bottom-0 inset-x-0 z-30 px-4 pb-3 pointer-events-none">
        <div className="pointer-events-auto max-w-md mx-auto h-16 px-2 rounded-2xl bg-white/90 backdrop-blur-xl shadow-lg border border-slate-200/80 grid grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => setActiveTab("request")}
            className="flex flex-col items-center justify-center gap-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded-xl"
          >
            <div
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                activeTab === "request"
                  ? "bg-[#E8F0FE] text-[#1A73E8]"
                  : "text-[#64748B]"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span
              className={`text-[11px] font-medium ${
                activeTab === "request" ? "text-[#1A73E8]" : "text-[#64748B]"
              }`}
            >
              Request
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className="flex flex-col items-center justify-center gap-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded-xl"
          >
            <div
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                activeTab === "create"
                  ? "bg-[#1A73E8] text-white shadow-sm"
                  : "bg-[#E8F0FE] text-[#1A73E8]"
              }`}
            >
              <Plus className="w-4 h-4" />
            </div>
            <span
              className={`text-[11px] font-medium ${
                activeTab === "create" ? "text-[#1A73E8]" : "text-[#64748B]"
              }`}
            >
              Create
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("explore")}
            className="flex flex-col items-center justify-center gap-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded-xl"
          >
            <div
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                activeTab === "explore"
                  ? "bg-[#E8F0FE] text-[#1A73E8]"
                  : "text-[#64748B]"
              }`}
            >
              <Compass className="w-4 h-4" />
            </div>
            <span
              className={`text-[11px] font-medium ${
                activeTab === "explore" ? "text-[#1A73E8]" : "text-[#64748B]"
              }`}
            >
              Explore
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("rooms")}
            className="flex flex-col items-center justify-center gap-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded-xl"
          >
            <div
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                activeTab === "rooms"
                  ? "bg-[#E8F0FE] text-[#1A73E8]"
                  : "text-[#64748B]"
              }`}
            >
              <Users className="w-4 h-4" />
            </div>
            <span
              className={`text-[11px] font-medium ${
                activeTab === "rooms" ? "text-[#1A73E8]" : "text-[#64748B]"
              }`}
            >
              Rooms
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
