import React, { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { MapPin, Compass, PlusCircle, Users, History } from "lucide-react";
import { auth, googleProvider } from "./firebase";
import {
  fetchUserProfile,
  getCachedProfile,
  saveUserProfile,
} from "./services/userService";
import {
  closeOrderAndGroup,
  createOrder,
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
import { isGroupActive } from "./constants/platforms";
import LoginView from "./components/LoginView";
import OnboardingView from "./components/OnboardingView";
import ProfileMenu from "./components/ProfileMenu";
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
  const [activeTab, setActiveTab] = useState("nearby");

  const [orders, setOrders] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [myGroups, setMyGroups] = useState([]);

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

  // Request location once signed in and onboarded
  useEffect(() => {
    if (user && profile?.profileCompleted && locationState.status === "idle") {
      requestLocation();
    }
  }, [user, profile?.profileCompleted, locationState.status, requestLocation]);

  // Real-time Firestore listeners once onboarded
  useEffect(() => {
    if (!user?.uid || !profile?.profileCompleted) {
      setOrders([]);
      setMyRequests([]);
      setIncomingRequests([]);
      setMyGroups([]);
      return;
    }

    const unsubOrders = subscribeOrders(setOrders);
    const unsubMyReq = subscribeMyRequests(user.uid, setMyRequests);
    const unsubIncoming = subscribeIncomingRequests(user.uid, setIncomingRequests);
    const unsubGroups = subscribeMyGroups(user.uid, setMyGroups);

    return () => {
      unsubOrders();
      unsubMyReq();
      unsubIncoming();
      unsubGroups();
    };
  }, [user?.uid, profile?.profileCompleted]);

  const activeGroup = useMemo(() => {
    const nowMs = Date.now();
    return myGroups.find((g) => isGroupActive(g, nowMs)) || null;
  }, [myGroups]);

  const pendingIncomingCount = useMemo(() => {
    if (!activeGroup) return 0;
    return incomingRequests.filter(
      (r) => r.status === "pending" && r.orderId === activeGroup.orderId
    ).length;
  }, [incomingRequests, activeGroup]);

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
      setActiveTab("nearby");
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
    setActiveTab("group");
  };

  const handleSendJoinRequest = async ({ order, input }) => {
    await sendJoinRequest({ user, profile, order, input });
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

  const tabs = [
    { id: "nearby", label: "Nearby", icon: Compass },
    { id: "create", label: "Create", icon: PlusCircle },
    {
      id: "group",
      label: "Group",
      icon: Users,
      badge: pendingIncomingCount > 0 ? pendingIncomingCount : activeGroup ? "•" : null,
    },
    { id: "history", label: "History", icon: History },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#ffffff] dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3]">
      {/* Clean Google-style top header */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between bg-[#ffffff]/90 dark:bg-[#131314]/90 backdrop-blur border-b border-[#e8eaed] dark:border-[#282a2c]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1a73e8] flex items-center justify-center text-white font-semibold text-sm tracking-tight">
            ONM
          </div>
          <span className="text-[19px] font-medium tracking-tight">
            OrderNearMe
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={requestLocation}
            title="Refresh GPS location"
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]"
          >
            <MapPin
              className={`w-3.5 h-3.5 ${
                locationState.status === "granted"
                  ? "text-[#188038] dark:text-[#81c995]"
                  : "text-[#d93025] dark:text-[#f28b82]"
              }`}
            />
            <span>
              {locationState.status === "granted"
                ? "150m GPS active"
                : locationState.status === "requesting"
                ? "Locating..."
                : "Enable location"}
            </span>
          </button>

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

      {/* Clean Navigation Tabs */}
      <nav className="border-b border-[#e8eaed] dark:border-[#282a2c] bg-[#ffffff] dark:bg-[#131314]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative h-12 px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? "border-[#1a73e8] text-[#1a73e8] dark:border-[#8ab4f8] dark:text-[#8ab4f8]"
                    : "border-transparent text-[#5f6368] dark:text-[#9aa0a6] hover:text-[#1f1f1f] dark:hover:text-[#e3e3e3]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1a73e8]/20 dark:text-[#8ab4f8]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === "nearby" && (
          <NearbyOrdersView
            user={user}
            locationState={locationState}
            onRequestLocation={requestLocation}
            orders={orders}
            myRequests={myRequests}
            hasActiveGroup={Boolean(activeGroup)}
            onSendJoinRequest={handleSendJoinRequest}
            onWithdrawRequest={withdrawJoinRequest}
            onGoToCreate={() => setActiveTab("create")}
            onGoToGroup={() => setActiveTab("group")}
          />
        )}

        {activeTab === "create" && (
          <CreateOrderView
            profile={profile}
            locationState={locationState}
            onRequestLocation={requestLocation}
            hasActiveGroup={Boolean(activeGroup)}
            onCreateOrder={handleCreateOrder}
            onGoToGroup={() => setActiveTab("group")}
          />
        )}

        {activeTab === "group" && (
          <ActiveGroupView
            user={user}
            profile={profile}
            activeGroup={activeGroup}
            incomingRequests={incomingRequests}
            onRespondRequest={respondToJoinRequest}
            onCloseGroup={closeOrderAndGroup}
            onGoToNearby={() => setActiveTab("nearby")}
            onGoToCreate={() => setActiveTab("create")}
          />
        )}

        {activeTab === "history" && (
          <HistoryView user={user} groups={myGroups} />
        )}
      </main>
    </div>
  );
}
