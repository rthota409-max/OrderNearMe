import React, { useEffect, useRef, useState } from "react";
import { Pencil, LogOut, Check, X, MapPin } from "lucide-react";
import { GENDER_OPTIONS } from "../services/userService";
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

  const menuRef = useRef(null);

  useEffect(() => {
    setName(profile?.name || "");
    setAge(String(profile?.age ?? ""));
    setGender(profile?.gender || "");
    setAddress(profile?.address || "");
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
      await onSaveProfile({ name, age, gender, address });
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
        className="flex items-center gap-2 p-1 rounded-full hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]"
      >
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt={profile?.name || "Profile"}
            className="w-9 h-9 rounded-full object-cover border border-[#dadce0] dark:border-[#3c4043]"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-[#1a73e8] text-white flex items-center justify-center text-sm font-medium">
            {avatarLetter}
          </div>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[376px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#282a2c] shadow-lg p-4 z-50">
          {/* Header with Google email */}
          <div className="flex items-center justify-between px-2 pb-3">
            <span className="text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] truncate">
              {user?.email}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setEditing(false);
              }}
              aria-label="Close profile menu"
              className="p-1 rounded-full text-[#5f6368] dark:text-[#9aa0a6] hover:bg-[#e8eaed] dark:hover:bg-[#3c4043]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Profile Card */}
          <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-[#e8eaed] dark:border-[#3c4043] p-4">
            <div className="flex items-center gap-3.5">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={profile?.name || "Profile"}
                  className="w-12 h-12 rounded-full object-cover shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#1a73e8] text-white flex items-center justify-center text-lg font-medium shrink-0">
                  {avatarLetter}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-base font-medium truncate">
                    {profile?.name || "User"}
                  </p>
                  <UserRatingBadge uid={user?.uid} />
                </div>
                <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                  {profile?.age ? `${profile.age} yrs` : ""}
                  {profile?.age && profile?.gender ? " · " : ""}
                  {profile?.gender || ""}
                </p>
              </div>
            </div>

            {savedNotice && (
              <div className="mt-3 rounded-xl bg-[#e6f4ea] dark:bg-[#1e4620] px-3 py-2 text-xs text-[#137333] dark:text-[#81c995] flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Profile saved</span>
              </div>
            )}

            {!editing ? (
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="rounded-xl bg-[#f8f9fa] dark:bg-[#131314] px-3 py-2.5">
                  <p className="text-[#5f6368] dark:text-[#9aa0a6] mb-0.5">Address</p>
                  <p className="text-sm text-[#1f1f1f] dark:text-[#e3e3e3] break-words">
                    {profile?.address || "—"}
                  </p>
                </div>

                <div className="rounded-xl bg-[#f8f9fa] dark:bg-[#131314] px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#1a73e8] dark:text-[#8ab4f8] shrink-0" />
                    <span className="text-[#5f6368] dark:text-[#9aa0a6] truncate">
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
                      className="text-[#1a73e8] dark:text-[#8ab4f8] font-medium hover:underline shrink-0"
                    >
                      Allow
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="mt-2 w-full h-9 rounded-full border border-[#dadce0] dark:border-[#3c4043] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] text-xs font-medium flex items-center justify-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit profile</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSave} className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-xs focus:outline-none focus:border-[#1a73e8]"
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1">
                      Age
                    </label>
                    <input
                      type="number"
                      min="13"
                      max="100"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-xs focus:outline-none focus:border-[#1a73e8]"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1">
                      Gender
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-xs focus:outline-none focus:border-[#1a73e8]"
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
                  <label className="block text-[11px] font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1">
                    Address
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-xs resize-none focus:outline-none focus:border-[#1a73e8]"
                    required
                  />
                </div>

                {error && (
                  <p className="text-xs text-[#c5221f] dark:text-[#f28b82]">{error}</p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={saving}
                    className="flex-1 h-9 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-9 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save profile"}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Log out button */}
          <button
            type="button"
            onClick={onSignOut}
            className="mt-3 w-full h-10 rounded-full bg-white dark:bg-[#1e1f20] border border-[#dadce0] dark:border-[#3c4043] hover:bg-[#f1f3f4] dark:hover:bg-[#333537] text-xs font-medium flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Log out</span>
          </button>
        </div>
      )}
    </div>
  );
}
