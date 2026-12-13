import React, { useEffect, useRef, useState } from "react";
import { Pencil, LogOut, Check, X, MapPin, Bell } from "lucide-react";
import { GENDER_OPTIONS } from "../services/userService";
import {
  enablePushNotifications,
  getNotificationPermission,
  updateNotificationPreferences,
} from "../services/pushService";
import UserRatingBadge from "./UserRatingBadge";

export default function ProfileMenu({
  user,
  profile,
  locationState,
  onRequestLocation,
  onSaveProfile,
  onSignOut,
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const [name, setName] = useState(profile?.name || "");
  const [age, setAge] = useState(String(profile?.age ?? ""));
  const [gender, setGender] = useState(profile?.gender || "");
  const [address, setAddress] = useState(profile?.address || "");
  const [upiId, setUpiId] = useState(profile?.upiId || "");
  const [notifEnabled, setNotifEnabled] = useState(
    profile?.notificationsEnabled !== false
  );
  const [nearbyAlerts, setNearbyAlerts] = useState(
    profile?.nearbyAlertsEnabled !== false
  );
  const [permState, setPermState] = useState(() => getNotificationPermission());
  const [showBlockedHelp, setShowBlockedHelp] = useState(false);

  const menuRef = useRef(null);

  useEffect(() => {
    setName(profile?.name || "");
    setAge(String(profile?.age ?? ""));
    setGender(profile?.gender || "");
    setAddress(profile?.address || "");
    setUpiId(profile?.upiId || "");
    setNotifEnabled(profile?.notificationsEnabled !== false);
    setNearbyAlerts(profile?.nearbyAlertsEnabled !== false);
    setPermState(getNotificationPermission());
  }, [profile]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
        setEditing(false);
        setError("");
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setEditing(false);
        setError("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleStartEdit = () => {
    setName(profile?.name || "");
    setAge(String(profile?.age ?? ""));
    setGender(profile?.gender || "");
    setAddress(profile?.address || "");
    setUpiId(profile?.upiId || "");
    setError("");
    setSavedNotice(false);
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setEditing(false);
    setError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSaveProfile({ name, age, gender, address, upiId });
      setEditing(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setError(err?.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const avatarLetter = (profile?.name || user?.email || "U")[0].toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open profile menu"
        aria-expanded={open}
        className="flex items-center gap-2 p-0.5 rounded-full hover:bg-slate-100 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
      >
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt={profile?.name || "Profile"}
            className="w-9 h-9 rounded-full object-cover border border-slate-200"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-[#1A73E8] text-white flex items-center justify-center text-sm font-semibold shadow-sm">
            {avatarLetter}
          </div>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[376px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-xl p-4 z-50">
          <div className="flex items-center justify-between px-2 pb-3">
            <span className="text-xs font-medium text-[#475569] truncate">
              {user?.email}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setEditing(false);
              }}
              aria-label="Close profile menu"
              className="p-1 rounded-full text-[#475569] hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4">
            <div className="flex items-center gap-3.5">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={profile?.name || "Profile"}
                  className="w-12 h-12 rounded-full object-cover shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#1A73E8] text-white flex items-center justify-center text-lg font-semibold shrink-0">
                  {avatarLetter}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-base font-semibold text-[#0F172A] truncate">
                    {profile?.name || "User"}
                  </p>
                  <UserRatingBadge uid={user?.uid} />
                </div>
                <p className="text-xs text-[#475569]">
                  {profile?.age ? `${profile.age} yrs` : ""}
                  {profile?.age && profile?.gender ? " · " : ""}
                  {profile?.gender || ""}
                </p>
              </div>
            </div>

            {savedNotice && (
              <div className="mt-3 rounded-xl bg-[#DCFCE7] px-3 py-2 text-xs text-[#16A34A] font-medium flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Profile saved</span>
              </div>
            )}

            {!editing ? (
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="rounded-xl bg-white border border-slate-200/80 px-3 py-2.5">
                  <p className="text-[#94A3B8] mb-0.5">Address</p>
                  <p className="text-sm text-[#0F172A] break-words">
                    {profile?.address || "—"}
                  </p>
                </div>

                {profile?.upiId && (
                  <div className="rounded-xl bg-white border border-slate-200/80 px-3 py-2.5">
                    <p className="text-[#94A3B8] mb-0.5">Default UPI ID</p>
                    <p className="text-xs font-medium text-[#0F172A] truncate">
                      {profile.upiId}
                    </p>
                  </div>
                )}

                <div className="rounded-xl bg-white border border-slate-200/80 px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#1A73E8] shrink-0" />
                    <span className="text-[#475569] truncate">
                      {locationState.status === "granted"
                        ? "Location access active"
                        : locationState.status === "requesting"
                        ? "Checking location..."
                        : "Location not active"}
                    </span>
                  </div>
                  {locationState.status !== "granted" && (
                    <button
                      type="button"
                      onClick={onRequestLocation}
                      className="text-[#1A73E8] font-medium hover:underline shrink-0"
                    >
                      Allow
                    </button>
                  )}
                </div>

                {/* Notification Preferences */}
                <div className="rounded-xl bg-white border border-slate-200/80 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Bell className="w-3.5 h-3.5 text-[#1A73E8] shrink-0" />
                      <span className="font-semibold text-[#0F172A] truncate">
                        Notification Preferences
                      </span>
                    </div>
                    {permState === "granted" && notifEnabled ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] text-[10px] font-semibold">
                        Allowed
                      </span>
                    ) : permState === "denied" ? (
                      <button
                        type="button"
                        onClick={() => setShowBlockedHelp((v) => !v)}
                        className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[10px] font-semibold underline"
                      >
                        Blocked
                      </button>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#64748B] text-[10px] font-semibold">
                        Off
                      </span>
                    )}
                  </div>

                  {showBlockedHelp && permState === "denied" && (
                    <p className="text-[11px] text-[#475569] bg-[#F8FAFC] rounded-lg p-2">
                      Blocked in browser settings. Tap the lock icon in your address bar → Permissions → Allow Notifications, then reload.
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#475569]">Order &amp; Chat Notifications</span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!notifEnabled && permState !== "granted") {
                          const res = await enablePushNotifications(user?.uid);
                          setPermState(res.permission);
                          setNotifEnabled(res.permission === "granted");
                        } else {
                          const next = !notifEnabled;
                          setNotifEnabled(next);
                          await updateNotificationPreferences(user?.uid, {
                            notificationsEnabled: next,
                          });
                        }
                      }}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        notifEnabled && permState === "granted"
                          ? "bg-[#E8F0FE] text-[#1967D2]"
                          : "bg-slate-100 text-[#64748B]"
                      }`}
                    >
                      {notifEnabled && permState === "granted" ? "On" : "Off"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#475569]">Nearby Live Orders (150m)</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const next = !nearbyAlerts;
                        setNearbyAlerts(next);
                        await updateNotificationPreferences(user?.uid, {
                          nearbyAlertsEnabled: next,
                        });
                      }}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        nearbyAlerts
                          ? "bg-[#E8F0FE] text-[#1967D2]"
                          : "bg-slate-100 text-[#64748B]"
                      }`}
                    >
                      {nearbyAlerts ? "On" : "Off"}
                    </button>
                  </div>

                  {permState === "default" && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await enablePushNotifications(user?.uid);
                        setPermState(res.permission);
                        setNotifEnabled(res.permission === "granted");
                      }}
                      className="w-full h-8 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[11px] font-semibold hover:bg-[#d2e3fc]"
                    >
                      Enable Browser Notifications
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="mt-2 w-full h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] flex items-center justify-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit profile</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSave} className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#475569] mb-1">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">
                      Age
                    </label>
                    <input
                      type="number"
                      min="13"
                      max="100"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">
                      Gender
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                      required
                    >
                      <option value="" disabled>
                        Select gender
                      </option>
                      {GENDER_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#475569] mb-1">
                    Address
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A] resize-none focus:outline-none focus:border-[#1A73E8]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#475569] mb-1">
                    Default UPI ID (optional)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. name@okicici"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1A73E8]"
                  />
                </div>

                {error && <p className="text-xs text-[#DC2626]">{error}</p>}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={saving}
                    className="flex-1 h-9 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-9 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save profile"}
                  </button>
                </div>
              </form>
            )}
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="mt-3 w-full h-10 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-[#0F172A] flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Log out</span>
          </button>
        </div>
      )}
    </div>
  );
}
