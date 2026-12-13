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
      className={`inline-flex items-center gap-0.5 text-xs font-medium text-[#f9ab00] ${className}`}
    >
      <Star className="w-3.5 h-3.5 fill-current" />
      <span>
        {summary.averageRating.toFixed(1)}{" "}
        <span className="text-[#5f6368] dark:text-[#9aa0a6] font-normal">
          ({summary.ratingCount})
        </span>
      </span>
    </span>
  );
}
