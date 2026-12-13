import React, { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { ShoppingBag, Plus, Compass, Users } from "lucide-react";
import { auth, googleProvider } from "./firebase";
import {
  fetchUserProfile,
  getCachedProfile,
  saveUserProfile,
} from "./services/userService";
import {
  cancelOrOrderAlone,
  closeAndFormGroup,
  closeOrderAndGroup,
  createOrder,
  extendOrderTime,
  subscribeOrders,
} from "./services/orderService";
import {
  respondToJoinRequest,
  sendJoinRequest,
  subscribeIncomingRequests,
  subscribeMyRequests,
  withdrawJoinRequest,
} from "./services/joinService";
import { subscribeMyGroups } from "./services/groupService";
import { subscribeNotifications } from "./services/notificationService";
import { isGroupActive, isOrderActive } from "./constants/platforms";
import LoginView from "./components/LoginView";
import OnboardingView from "./components/OnboardingView";
import ProfileMenu from "./components/ProfileMenu";
import NotificationsMenu from "./components/NotificationsMenu";
import OrderCard from "./components/OrderCard";
import NearbyOrdersView from "./components/NearbyOrdersView";
import CreateOrderView from "./components/CreateOrderView";
import ActiveGroupView from "./components/ActiveGroupView";
import HistoryView from "./components/HistoryView";

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("request");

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
        maximumAge: 60000,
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

  const nowMs = Date.now();

  const activeGroup = useMemo(() => {
    return myGroups.find((g) => isGroupActive(g, nowMs)) || null;
  }, [myGroups, nowMs]);

  const myActiveOrder = useMemo(() => {
    if (!user?.uid) return null;
    return (
      orders.find(
        (o) =>
          (o.creatorId === user.uid || o.ownerId === user.uid) &&
          isOrderActive(o, nowMs) &&
          o.status !== "matched"
      ) || null
    );
  }, [orders, user?.uid, nowMs]);

  const pendingMyRequests = useMemo(() => {
    return myRequests.filter((r) => r.status === "pending");
  }, [myRequests]);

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
    await createOrder({
      user,
      profile,
      coords: locationState.coords,
      input,
    });
    setActiveTab("request");
  };

  const handleSendJoinRequest = async ({ order, input }) => {
    await sendJoinRequest({ user, profile, order, input });
  };

  const handleCloseAndFormGroup = async ({ orderId, groupId }) => {
    await closeAndFormGroup({ orderId, groupId });
    setActiveTab("rooms");
  };

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#ffffff] dark:bg-[#131314] text-[#5f6368] dark:text-[#9aa0a6]">
        <div className="flex items-center gap-3 text-sm">
          <div className="w-5 h-5 rounded-full border-2 border-[#1a73e8] border-t-transparent animate-spin" />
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

  return (
    <div className="min-h-screen flex flex-col bg-[#ffffff] dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3] pb-24">
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between bg-[#ffffff]/90 dark:bg-[#131314]/90 backdrop-blur border-b border-[#e8eaed] dark:border-[#282a2c]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#1a73e8] flex items-center justify-center text-white font-semibold text-xs tracking-tight shrink-0">
            ONM
          </div>
          <div className="min-w-0">
            <p className="text-[17px] font-medium tracking-tight leading-tight">
              OrderNearMe
            </p>
            <p className="text-[11px] text-[#5f6368] dark:text-[#9aa0a6] truncate max-w-[160px] sm:max-w-[260px]">
              {profile.address}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <NotificationsMenu notifications={notifications} />
          <ProfileMenu
            user={user}
            profile={profile}
            locationState={locationState}
            onRequestLocation={requestLocation}
            onSaveProfile={handleSaveProfile}
            onSignOut={handleSignOut}
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 pt-4 space-y-4">
        {/* Nearby Orders Near You Banner */}
        <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                locationState.status === "granted"
                  ? "bg-[#188038] dark:bg-[#81c995]"
                  : "bg-[#d93025]"
              }`}
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-medium truncate">
                Nearby Orders Near You
              </p>
              <p className="text-[11px] text-[#5f6368] dark:text-[#9aa0a6] truncate">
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
            className="shrink-0 px-3 py-1 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] text-[11px] font-medium hover:bg-[#d2e3fc]"
          >
            150m Near Only
          </button>
        </div>

        {/* REQUEST TAB */}
        {activeTab === "request" && (
          <div className="space-y-4">
            {myActiveOrder ? (
              <OrderCard
                order={myActiveOrder}
                user={user}
                pendingRequests={incomingRequests.filter(
                  (r) => r.status === "pending" && r.orderId === myActiveOrder.id
                )}
                onRespondRequest={respondToJoinRequest}
                onCloseAndFormGroup={handleCloseAndFormGroup}
                onExtendTime={extendOrderTime}
                onOrderAlone={cancelOrOrderAlone}
                onCancelOrder={cancelOrOrderAlone}
              />
            ) : pendingMyRequests.length > 0 ? (
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] px-1">
                  Your Pending Join Requests
                </p>
                {pendingMyRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium capitalize">
                        {req.platform} · ₹{req.contributionAmount}
                      </p>
                      <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] truncate">
                        Waiting for host to accept{req.itemNote ? ` · ${req.itemNote}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => withdrawJoinRequest(req.id)}
                      className="h-8 px-3.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-xs font-medium text-[#c5221f] dark:text-[#f28b82] hover:bg-[#fce8e6]"
                    >
                      Withdraw
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
                <p className="text-base font-medium">No active order request</p>
                <p className="mt-1 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
                  Create an order or explore nearby orders within 150m.
                </p>
                <div className="mt-5 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("explore")}
                    className="h-10 px-5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
                  >
                    Explore nearby
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("create")}
                    className="h-10 px-5 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium"
                  >
                    Create order
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CREATE TAB */}
        {activeTab === "create" && (
          <CreateOrderView
            locationState={locationState}
            onRequestLocation={requestLocation}
            hasActiveGroup={Boolean(activeGroup)}
            onCreateOrder={handleCreateOrder}
            onGoToGroup={() => setActiveTab("rooms")}
            onClose={() => setActiveTab("request")}
          />
        )}

        {/* EXPLORE TAB */}
        {activeTab === "explore" && (
          <NearbyOrdersView
            user={user}
            locationState={locationState}
            onRequestLocation={requestLocation}
            orders={orders}
            myRequests={myRequests}
            incomingRequests={incomingRequests}
            hasActiveGroup={Boolean(activeGroup)}
            onSendJoinRequest={handleSendJoinRequest}
            onWithdrawRequest={withdrawJoinRequest}
            onRespondRequest={respondToJoinRequest}
            onCloseAndFormGroup={handleCloseAndFormGroup}
            onExtendTime={extendOrderTime}
            onOrderAlone={cancelOrOrderAlone}
            onCancelOrder={cancelOrOrderAlone}
            onGoToCreate={() => setActiveTab("create")}
            onGoToGroup={() => setActiveTab("rooms")}
          />
        )}

        {/* ROOMS TAB (Active Group + Previous Groups History) */}
        {activeTab === "rooms" && (
          <div className="space-y-8">
            <ActiveGroupView
              user={user}
              profile={profile}
              activeGroup={activeGroup}
              incomingRequests={incomingRequests}
              onRespondRequest={respondToJoinRequest}
              onCloseGroup={closeOrderAndGroup}
              onGoToNearby={() => setActiveTab("explore")}
              onGoToCreate={() => setActiveTab("create")}
            />
            <HistoryView user={user} groups={myGroups} />
          </div>
        )}
      </main>

      {/* Bottom Navigation Bar (Request | Create | Explore | Rooms) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-[#e8eaed] dark:border-[#282a2c] bg-[#ffffff]/95 dark:bg-[#131314]/95 backdrop-blur">
        <div className="max-w-xl mx-auto h-16 px-2 grid grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => setActiveTab("request")}
            className="flex flex-col items-center justify-center gap-1"
          >
            <div
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                activeTab === "request"
                  ? "bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1a73e8]/25 dark:text-[#8ab4f8]"
                  : "text-[#5f6368] dark:text-[#9aa0a6]"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span
              className={`text-[11px] font-medium ${
                activeTab === "request"
                  ? "text-[#1a73e8] dark:text-[#8ab4f8]"
                  : "text-[#5f6368] dark:text-[#9aa0a6]"
              }`}
            >
              Request
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className="flex flex-col items-center justify-center gap-1"
          >
            <div
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                activeTab === "create"
                  ? "bg-[#1a73e8] text-white dark:bg-[#8ab4f8] dark:text-[#041e49]"
                  : "bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1a73e8]/20 dark:text-[#8ab4f8]"
              }`}
            >
              <Plus className="w-4 h-4" />
            </div>
            <span
              className={`text-[11px] font-medium ${
                activeTab === "create"
                  ? "text-[#1a73e8] dark:text-[#8ab4f8]"
                  : "text-[#5f6368] dark:text-[#9aa0a6]"
              }`}
            >
              Create
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("explore")}
            className="flex flex-col items-center justify-center gap-1"
          >
            <div
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                activeTab === "explore"
                  ? "bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1a73e8]/25 dark:text-[#8ab4f8]"
                  : "text-[#5f6368] dark:text-[#9aa0a6]"
              }`}
            >
              <Compass className="w-4 h-4" />
            </div>
            <span
              className={`text-[11px] font-medium ${
                activeTab === "explore"
                  ? "text-[#1a73e8] dark:text-[#8ab4f8]"
                  : "text-[#5f6368] dark:text-[#9aa0a6]"
              }`}
            >
              Explore
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("rooms")}
            className="flex flex-col items-center justify-center gap-1"
          >
            <div
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                activeTab === "rooms"
                  ? "bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1a73e8]/25 dark:text-[#8ab4f8]"
                  : "text-[#5f6368] dark:text-[#9aa0a6]"
              }`}
            >
              <Users className="w-4 h-4" />
            </div>
            <span
              className={`text-[11px] font-medium ${
                activeTab === "rooms"
                  ? "text-[#1a73e8] dark:text-[#8ab4f8]"
                  : "text-[#5f6368] dark:text-[#9aa0a6]"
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
