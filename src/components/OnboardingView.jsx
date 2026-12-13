import React, { useEffect, useState } from "react";
import { MapPin, CheckCircle2, AlertCircle, LogOut } from "lucide-react";
import { GENDER_OPTIONS } from "../services/userService";

export default function OnboardingView({
  user,
  locationState,
  onRequestLocation,
  onSaveProfile,
  onSignOut,
  saving,
  error,
}) {
  const [name, setName] = useState(user?.displayName || "");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [address, setAddress] = useState("");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (locationState.status === "idle") {
      onRequestLocation();
    }
  }, [locationState.status, onRequestLocation]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (locationState.status !== "granted") {
      setLocalError("Please allow location access so OrderNearMe can verify your area.");
      onRequestLocation();
      return;
    }

    try {
      await onSaveProfile({ name, age, gender, address });
    } catch (err) {
      setLocalError(err?.message || "Could not save your profile.");
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen flex flex-col bg-[#ffffff] dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3]">
      <header className="px-6 py-4 flex items-center justify-between border-b border-[#e8eaed] dark:border-[#282a2c]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1a73e8] flex items-center justify-center text-white font-semibold text-sm tracking-tight">
            ONM
          </div>
          <span className="text-[19px] font-medium tracking-tight">OrderNearMe</span>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[480px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl sm:text-2xl font-medium tracking-tight">
              Set up your profile
            </h1>
            <p className="mt-1.5 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
              Your details are linked to your Google Account so you only do this once.
            </p>
          </div>

          {/* Locked Google Account chip */}
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] px-3.5 py-2.5">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || "Google account"}
                className="w-8 h-8 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#1a73e8] text-white flex items-center justify-center text-xs font-medium">
                {(user?.email || "U")[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                Google Account (Unique ID)
              </p>
              <p className="text-sm font-medium truncate">{user?.email}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                Full name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]"
                required
              />
            </div>

            {/* Age & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                  Age
                </label>
                <input
                  type="number"
                  min="13"
                  max="100"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="20"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                  Gender
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {GENDER_OPTIONS.map((option) => {
                    const selected = gender === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setGender(option)}
                        className={`h-11 px-3 rounded-xl border text-xs font-medium transition-colors ${
                          selected
                            ? "border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8] dark:border-[#8ab4f8] dark:bg-[#1a73e8]/20 dark:text-[#8ab4f8]"
                            : "border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Address (typed only) */}
            <div>
              <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Type your hostel, room number, PG, or street address"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm resize-none focus:outline-none focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]"
                required
              />
            </div>

            {/* Location Access */}
            <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {locationState.status === "granted" ? (
                    <CheckCircle2 className="w-5 h-5 text-[#188038] dark:text-[#81c995] shrink-0" />
                  ) : locationState.status === "error" ? (
                    <AlertCircle className="w-5 h-5 text-[#d93025] dark:text-[#f28b82] shrink-0" />
                  ) : (
                    <MapPin className="w-5 h-5 text-[#1a73e8] dark:text-[#8ab4f8] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Location access</p>
                    <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] truncate">
                      {locationState.status === "granted"
                        ? "GPS location granted"
                        : locationState.status === "requesting"
                        ? "Requesting location permission..."
                        : locationState.error || "Required to detect your area"}
                    </p>
                  </div>
                </div>

                {locationState.status !== "granted" && (
                  <button
                    type="button"
                    onClick={onRequestLocation}
                    disabled={locationState.status === "requesting"}
                    className="shrink-0 px-3.5 py-1.5 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] text-xs font-medium hover:bg-[#d2e3fc] dark:hover:bg-[#1a73e8]/30 disabled:opacity-60"
                  >
                    {locationState.status === "requesting" ? "Checking..." : "Allow"}
                  </button>
                )}
              </div>
            </div>

            {displayError && (
              <div className="rounded-xl bg-[#fce8e6] dark:bg-[#5c2b29] px-3.5 py-2.5 text-xs text-[#c5221f] dark:text-[#f28b82]">
                {displayError}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full h-11 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:hover:bg-[#aecbfa] text-white dark:text-[#041e49] text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? "Saving..." : "Save and continue"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
