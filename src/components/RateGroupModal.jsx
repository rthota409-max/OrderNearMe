import React, { useMemo, useState } from "react";
import { Star, X } from "lucide-react";
import {
  RATING_REASON_CHIPS,
  validateRatingsSubmission,
} from "../services/ratingValidation";

export default function RateGroupModal({
  group,
  user,
  onSubmitRatings,
  onSkipRatings,
  onClose,
}) {
  const [ratingsByUser, setRatingsByUser] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [error, setError] = useState("");

  const hostUid = group?.creatorId || group?.ownerId || "";
  const isHost = hostUid === user?.uid;

  const rateableMembers = useMemo(() => {
    const raw = Array.isArray(group?.members) ? group.members.filter(Boolean) : [];
    const others = raw.filter((m) => m.uid && m.uid !== user?.uid);
    // Pin host first for non-host members
    return others.sort((a, b) => {
      const aHost = a.role === "creator" || a.uid === hostUid;
      const bHost = b.role === "creator" || b.uid === hostUid;
      if (aHost && !bHost) return -1;
      if (!aHost && bHost) return 1;
      return 0;
    });
  }, [group?.members, user?.uid, hostUid]);

  const liveValidation = useMemo(
    () =>
      validateRatingsSubmission({
        fromUserId: user?.uid,
        isHost,
        hostUid,
        ratingsByUser,
      }),
    [user?.uid, isHost, hostUid, ratingsByUser]
  );

  const handleSelectStars = (memberUid, stars) => {
    setError("");
    setRatingsByUser((prev) => {
      const existing = prev[memberUid] || {};
      return {
        ...prev,
        [memberUid]: {
          ...existing,
          stars,
        },
      };
    });
  };

  const handleChangeReason = (memberUid, reason) => {
    setError("");
    setRatingsByUser((prev) => {
      const existing = prev[memberUid] || {};
      return {
        ...prev,
        [memberUid]: {
          ...existing,
          reason,
        },
      };
    });
  };

  const handleSelectChip = (memberUid, chip) => {
    setError("");
    setRatingsByUser((prev) => {
      const existing = prev[memberUid] || {};
      const current = (existing.reason || "").trim();
      const next = current
        ? current.includes(chip)
          ? current
          : `${current}, ${chip}`
        : chip;
      return {
        ...prev,
        [memberUid]: {
          ...existing,
          reason: next,
        },
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const check = validateRatingsSubmission({
      fromUserId: user?.uid,
      isHost,
      hostUid,
      ratingsByUser,
    });
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitRatings({ group, ratingsByUser });
    } catch (err) {
      setError(err?.message || "Could not submit ratings.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkip = async () => {
    if (!isHost) return;
    setSkipping(true);
    setError("");
    try {
      await onSkipRatings({ groupId: group.id });
    } catch (err) {
      setError(err?.message || "Could not skip ratings.");
    } finally {
      setSkipping(false);
    }
  };

  if (!group) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-[460px] max-h-[90vh] overflow-y-auto rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-medium">Rate Group Members</h3>
            <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] mt-0.5 capitalize">
              {group.platform} order closed ·{" "}
              {isHost
                ? "Ratings are optional for the host"
                : "Rating the host is required"}
            </p>
          </div>
          {isHost && onClose && (
            <button
              type="button"
              onClick={handleSkip}
              disabled={skipping || submitting}
              aria-label="Close rating modal"
              className="p-1.5 rounded-full text-[#5f6368] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {rateableMembers.map((member) => {
            const memberIsHost =
              member.role === "creator" || member.uid === hostUid;
            const isRequiredRow = !isHost && memberIsHost;
            const entry = ratingsByUser[member.uid] || {};
            const stars = entry.stars || 0;
            const reason = entry.reason || "";
            const needsReason = stars > 0 && stars < 5;
            const missingReason = needsReason && reason.trim().length === 0;

            return (
              <div
                key={member.uid}
                className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{member.name}</p>
                    {memberIsHost && (
                      <span className="px-2 py-0.5 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/25 text-[#1a73e8] dark:text-[#8ab4f8] text-[10px] font-semibold">
                        Host
                      </span>
                    )}
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      isRequiredRow
                        ? "bg-[#fce8e6] dark:bg-[#5c2b29] text-[#c5221f] dark:text-[#f28b82]"
                        : "bg-[#e8eaed] dark:bg-[#282a2c] text-[#5f6368] dark:text-[#9aa0a6]"
                    }`}
                  >
                    {isRequiredRow ? "Required" : "Optional"}
                  </span>
                </div>

                {/* 1-5 Star Selector */}
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = value <= stars;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleSelectStars(member.uid, value)}
                        aria-label={`Rate ${member.name} ${value} stars`}
                        className="p-1 rounded-lg hover:bg-[#e8eaed] dark:hover:bg-[#282a2c] transition-colors"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            active
                              ? "text-[#f9ab00] fill-[#f9ab00]"
                              : "text-[#dadce0] dark:text-[#5f6368]"
                          }`}
                        />
                      </button>
                    );
                  })}
                  {stars > 0 && (
                    <span className="ml-2 text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                      {stars}★
                    </span>
                  )}
                </div>

                {/* Conditional Reason / Note */}
                {stars > 0 && (
                  <div className="space-y-2 pt-1">
                    {needsReason && (
                      <div className="flex flex-wrap gap-1.5">
                        {RATING_REASON_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => handleSelectChip(member.uid, chip)}
                            className="px-2.5 py-1 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] hover:bg-[#e8f0fe] dark:hover:bg-[#1a73e8]/20 text-[11px] text-[#5f6368] dark:text-[#9aa0a6]"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}

                    <input
                      type="text"
                      value={reason}
                      onChange={(e) =>
                        handleChangeReason(member.uid, e.target.value)
                      }
                      placeholder={
                        needsReason
                          ? "Reason (Required for ratings below 5★)"
                          : "Add a note (Optional)"
                      }
                      className={`w-full h-10 px-3 rounded-xl border bg-white dark:bg-[#1e1f20] text-xs focus:outline-none ${
                        missingReason
                          ? "border-[#d93025] dark:border-[#f28b82] focus:border-[#d93025]"
                          : "border-[#dadce0] dark:border-[#3c4043] focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]"
                      }`}
                    />

                    {missingReason && (
                      <p className="text-[11px] text-[#d93025] dark:text-[#f28b82]">
                        Reason is required for ratings below 5★.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {error && (
            <div className="rounded-xl bg-[#fce8e6] dark:bg-[#5c2b29] px-3.5 py-2.5 text-xs text-[#c5221f] dark:text-[#f28b82]">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {isHost && (
              <button
                type="button"
                onClick={handleSkip}
                disabled={skipping || submitting}
                className="flex-1 h-10 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] disabled:opacity-60"
              >
                {skipping ? "Skipping..." : "Skip"}
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || skipping || !liveValidation.valid}
              className="flex-1 h-10 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Submitting..." : "Submit Ratings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
