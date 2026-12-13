import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { subscribeUserRatingSummary } from "../services/ratingService";

export default function UserRatingBadge({ uid, className = "" }) {
  const [summary, setSummary] = useState({
    averageRating: 5.0,
    ratingCount: 0,
  });

  useEffect(() => {
    if (!uid) return;
    const unsub = subscribeUserRatingSummary(uid, setSummary);
    return () => unsub();
  }, [uid]);

  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-semibold text-[#D97706] ${className}`}
    >
      <Star className="w-3.5 h-3.5 fill-current" />
      <span>
        {summary.averageRating.toFixed(1)}{" "}
        <span className="text-[#94A3B8] font-normal">
          ({summary.ratingCount})
        </span>
      </span>
    </span>
  );
}
