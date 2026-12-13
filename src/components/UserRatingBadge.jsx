import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { subscribeUserRatingSummary } from "../services/ratingService";

export default function UserRatingBadge({ uid, className = "" }) {
  const [state, setState] = useState({
    loaded: false,
    averageRating: 0,
    ratingCount: 0,
  });

  useEffect(() => {
    if (!uid) return;
    setState((prev) => ({ ...prev, loaded: false }));
    const unsub = subscribeUserRatingSummary(uid, (summary) => {
      setState({
        loaded: true,
        averageRating: summary.averageRating,
        ratingCount: summary.ratingCount,
      });
    });
    return () => unsub();
  }, [uid]);

  if (!state.loaded) {
    return (
      <span
        className={`inline-block w-14 h-4 rounded-full bg-slate-200/80 animate-pulse ${className}`}
        aria-label="Loading rating"
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums text-[#D97706] ${className}`}
    >
      <Star className="w-3.5 h-3.5 fill-current" />
      <span>
        {state.averageRating.toFixed(1)}{" "}
        <span className="text-[#64748B] font-normal">
          ({state.ratingCount})
        </span>
      </span>
    </span>
  );
}
