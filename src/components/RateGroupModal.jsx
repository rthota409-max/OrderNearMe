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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
      <div className="w-full max-w-[460px] max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-[#0F172A]">Rate Group Members</h3>
            <p className="text-xs text-[#475569] mt-0.5 capitalize">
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
              className="p-1.5 rounded-full text-[#475569] hover:bg-slate-100"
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
                className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{member.name}</p>
                    {memberIsHost && (
                      <span className="px-2 py-0.5 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[10px] font-semibold">
                        Host
                      </span>
                    )}
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      isRequiredRow
                        ? "bg-[#FEE2E2] text-[#DC2626]"
                        : "bg-slate-200/70 text-[#475569]"
                    }`}
                  >
                    {isRequiredRow ? "Required" : "Optional"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = value <= stars;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleSelectStars(member.uid, value)}
                        aria-label={`Rate ${member.name} ${value} stars`}
                        className="p-1 rounded-lg hover:bg-slate-200/60 transition-colors"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            active
                              ? "text-[#D97706] fill-[#D97706]"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                  {stars > 0 && (
                    <span className="ml-2 text-xs font-medium text-[#475569]">
                      {stars}★
                    </span>
                  )}
                </div>

                {stars > 0 && (
                  <div className="space-y-2 pt-1">
                    {needsReason && (
                      <div className="flex flex-wrap gap-1.5">
                        {RATING_REASON_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => handleSelectChip(member.uid, chip)}
                            className="px-2.5 py-1 rounded-full border border-slate-200 bg-white hover:bg-[#E8F0FE] hover:text-[#1967D2] text-[11px] text-[#475569]"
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
                      className={`w-full h-10 px-3 rounded-xl border bg-white text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${
                        missingReason
                          ? "border-[#DC2626] focus:border-[#DC2626]"
                          : "border-slate-200 focus:border-[#1A73E8]"
                      }`}
                    />

                    {missingReason && (
                      <p className="text-[11px] text-[#DC2626]">
                        Reason is required for ratings below 5★.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {error && (
            <div className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs text-[#DC2626]">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {isHost && (
              <button
                type="button"
                onClick={handleSkip}
                disabled={skipping || submitting}
                className="flex-1 h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50 disabled:opacity-60"
              >
                {skipping ? "Skipping..." : "Skip"}
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || skipping || !liveValidation.valid}
              className="flex-1 h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Submitting..." : "Submit Ratings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
