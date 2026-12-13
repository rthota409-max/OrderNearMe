import React, { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { MapPin, RefreshCw, ShieldCheck } from "lucide-react";
import { auth, googleProvider } from "./firebase";
import {
  fetchUserProfile,
  getCachedProfile,
  saveUserProfile,
} from "./services/userService";
import LoginView from "./components/LoginView";
import OnboardingView from "./components/OnboardingView";
import ProfileMenu from "./components/ProfileMenu";

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState("");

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
    } catch (err) {
      setError(err?.message || "Could not sign out.");
    }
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

  const firstName = (profile.name || "there").trim().split(/\s+/)[0];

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
                ? "Location active"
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

      {/* Main clean canvas */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-[#1f1f1f] dark:text-[#e3e3e3]">
              Hello, {firstName}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#5f6368] dark:text-[#9aa0a6]">
              Your account is verified and your location is ready.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Location Status Card */}
            <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Current location</p>
                    <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                      {locationState.status === "granted"
                        ? "GPS access granted"
                        : locationState.status === "requesting"
                        ? "Detecting your location..."
                        : "Location permission needed"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={requestLocation}
                  aria-label="Refresh location"
                  className="p-2 rounded-full text-[#5f6368] dark:text-[#9aa0a6] hover:bg-[#e8eaed] dark:hover:bg-[#282a2c]"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${
                      locationState.status === "requesting" ? "animate-spin" : ""
                    }`}
                  />
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-[#e8eaed] dark:border-[#282a2c] text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                <p className="font-medium text-[#1f1f1f] dark:text-[#e3e3e3] mb-0.5">
                  Saved address
                </p>
                <p className="break-words">{profile.address}</p>
              </div>
            </div>

            {/* Verified Account Card */}
            <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#e6f4ea] dark:bg-[#1e4620] text-[#188038] dark:text-[#81c995] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium">Google Account</p>
                  <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] truncate">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#e8eaed] dark:border-[#282a2c] text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                <p className="font-medium text-[#1f1f1f] dark:text-[#e3e3e3] mb-0.5">
                  Profile details
                </p>
                <p>
                  {profile.name} · {profile.age} yrs · {profile.gender}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
