import React, { useEffect, useState } from "react";
import {
  Clock,
  MapPin,
  Star,
  Share2,
  X,
  Check,
  CheckCheck,
} from "lucide-react";
import {
  canFormGroup,
  MAX_EXTENSIONS,
  MAX_SEATS,
  PLATFORMS,
} from "../constants/platforms";
import { fetchUserGender } from "../services/userService";
import { fetchUserRatingSummary } from "../services/ratingService";

function formatCountdown(expiresAtMs, nowMs) {
  const diffSec = Math.max(0, Math.floor(((expiresAtMs || 0) - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function OrderCard({
  order,
  user,
  pendingRequests = [],
  myPendingRequest = null,
  hasActiveGroup = false,
  onOpenJoin,
  onWithdraw,
  onRespondRequest,
  onCloseAndFormGroup,
  onExtendTime,
  onOrderAlone,
  onCancelOrder,
  onOpenGroup,
}) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [busyAction, setBusyAction] = useState("");
  const [copied, setCopied] = useState(false);
  const [fallbackHostGender, setFallbackHostGender] = useState("");
  const [fallbackReqGenders, setFallbackReqGenders] = useState({});
  const [hostRating, setHostRating] = useState(5.0);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const hostUid = order.creatorId || order.ownerId;
    if (hostUid) {
      fetchUserRatingSummary(hostUid).then((summary) => {
        if (active && summary) {
          setHostRating(summary.averageRating);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [order.creatorId, order.ownerId]);

  useEffect(() => {
    let active = true;
    const direct = order.hostGender || order.creatorGender || "";
    const hostUid = order.creatorId || order.ownerId;
    if (!direct && hostUid) {
      fetchUserGender(hostUid).then((g) => {
        if (active && g) setFallbackHostGender(g);
      });
    }
    return () => {
      active = false;
    };
  }, [order.hostGender, order.creatorGender, order.creatorId, order.ownerId]);

  useEffect(() => {
    let active = true;
    const missing = pendingRequests.filter(
      (r) => !r.requesterGender && r.requesterId && !fallbackReqGenders[r.requesterId]
    );
    if (missing.length === 0) return;

    Promise.all(
      missing.map(async (r) => [r.requesterId, await fetchUserGender(r.requesterId)])
    ).then((entries) => {
      if (!active) return;
      const updates = {};
      for (const [uid, g] of entries) {
        if (g) updates[uid] = g;
      }
      if (Object.keys(updates).length > 0) {
        setFallbackReqGenders((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      active = false;
    };
  }, [pendingRequests, fallbackReqGenders]);

  const isCreator =
    order.creatorId === user.uid || order.ownerId === user.uid;
  const isAcceptedMember =
    Array.isArray(order.acceptedRequesterIds) &&
    order.acceptedRequesterIds.includes(user.uid);

  const platformMeta = PLATFORMS.find((p) => p.id === order.platform);
  const memberCount = order.memberCount || 1;
  const hasGroupMembers = canFormGroup(memberCount);
  const targetCart = order.targetCart || order.myAmount || 0;
  const acceptedCart = order.acceptedCartValue ?? order.currentCart ?? order.myAmount ?? 0;
  const needed = Math.max(0, targetCart - acceptedCart);
  const progressPct =
    targetCart > 0 ? Math.min(100, Math.round((acceptedCart / targetCart) * 100)) : 100;
  const extCount = order.extensionCount || 0;
  const avatarLetter = (order.creatorName || "U")[0].toUpperCase();

  const handleShare = async () => {
    const text = `Join my ${platformMeta?.name || order.platform} order on OrderNearMe! Target: ₹${targetCart}, ₹${needed} needed. ${window.location.origin}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "OrderNearMe", text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const runAction = async (key, fn) => {
    setBusyAction(key);
    try {
      await fn();
    } finally {
      setBusyAction("");
    }
  };

  return (
    <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-4 sm:p-5 space-y-4">
      {/* Top Row: Platform + Seats + Mode | Countdown */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className="px-3 py-1 rounded-full text-xs font-semibold"
            style={{
              backgroundColor: platformMeta?.accent || "#1a73e8",
              color: platformMeta?.text || "#ffffff",
            }}
          >
            {platformMeta?.name || order.platform}
          </span>

          <span className="px-2.5 py-1 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]">
            Seats {memberCount}/{MAX_SEATS}
          </span>

          <span className="px-2.5 py-1 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]">
            Meet &amp; Order
          </span>
        </div>

        <span className="px-2.5 py-1 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-xs font-medium text-[#1a73e8] dark:text-[#8ab4f8] inline-flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {formatCountdown(order.expiresAtMs, nowMs)}
        </span>
      </div>

      {/* Creator Row: Avatar + Name + Rating + Address */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] flex items-center justify-center font-semibold text-sm shrink-0">
          {avatarLetter}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm sm:text-base font-medium truncate">
              {order.creatorName}
            </p>
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#f9ab00]">
              <Star className="w-3.5 h-3.5 fill-current" />
              {hostRating.toFixed(1)}
            </span>
            { (order.hostGender || order.creatorGender || fallbackHostGender) && (
              <span className="px-2 py-0.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-[11px] font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                {order.hostGender || order.creatorGender || fallbackHostGender}
              </span>
            )}
          </div>
          <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] flex items-center gap-1 truncate mt-0.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{order.creatorAddress}</span>
            {typeof order.distanceMeters === "number" && (
              <span className="shrink-0">· {order.distanceMeters}m away</span>
            )}
          </p>
        </div>
      </div>

      {/* Cart Progress Box: Target | Needed / Progress / Accepted Cart */}
      <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="text-[#5f6368] dark:text-[#9aa0a6]">
            Target: <strong className="font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">₹{targetCart}</strong>
          </span>
          <span className="font-medium text-[#188038] dark:text-[#81c995]">
            {needed > 0 ? `₹${needed} needed` : "Target reached"}
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-[#e8eaed] dark:bg-[#282a2c] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#1a73e8] dark:bg-[#8ab4f8] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-[#5f6368] dark:text-[#9aa0a6]">
          <span>
            Current Cart: <strong className="font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">₹{acceptedCart}</strong>
          </span>
        </div>
      </div>

      {order.note && (
        <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] px-1">
          {order.note}
        </p>
      )}

      {/* Creator View: Pending Requests + Action Buttons */}
      {isCreator ? (
        <div className="space-y-3 pt-1">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">
              Pending Requests{pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ""}
            </p>

            {pendingRequests.length === 0 ? (
              <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                No pending requests yet.
              </p>
            ) : (
              pendingRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs sm:text-sm font-medium truncate">
                        {req.requesterName}
                      </p>
                      {(req.requesterGender || fallbackReqGenders[req.requesterId]) && (
                        <span className="px-2 py-0.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] text-[10px] font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                          {req.requesterGender || fallbackReqGenders[req.requesterId]}
                        </span>
                      )}
                      <span className="text-xs sm:text-sm font-medium text-[#1a73e8] dark:text-[#8ab4f8]">
                        · ₹{req.contributionAmount}
                      </span>
                    </div>
                    <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] truncate">
                      {req.requesterAddress}
                      {req.itemNote ? ` · ${req.itemNote}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyAction === `decline-${req.id}`}
                      onClick={() =>
                        runAction(`decline-${req.id}`, () =>
                          onRespondRequest({ req, decision: "rejected" })
                        )
                      }
                      className="h-8 px-3 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium text-[#c5221f] dark:text-[#f28b82] hover:bg-[#fce8e6] dark:hover:bg-[#5c2b29] inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyAction === `accept-${req.id}`}
                      onClick={() =>
                        runAction(`accept-${req.id}`, () =>
                          onRespondRequest({ req, decision: "accepted" })
                        )
                      }
                      className="h-8 px-3 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Primary full-width CTA: Close & Form Group */}
          <div className="space-y-1.5">
            <button
              type="button"
              disabled={!hasGroupMembers || busyAction === "form-group"}
              onClick={() =>
                runAction("form-group", () =>
                  onCloseAndFormGroup({
                    orderId: order.id,
                    groupId: order.groupId,
                    memberCount,
                  })
                )
              }
              className="w-full h-11 rounded-full bg-[#188038] hover:bg-[#137333] dark:bg-[#81c995] dark:text-[#042f13] text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <CheckCheck className="w-4 h-4" />
              <span>
                {busyAction === "form-group" ? "Opening group..." : "Close & Form Group"}
              </span>
            </button>
            {!hasGroupMembers && (
              <p className="text-[11px] text-center text-[#5f6368] dark:text-[#9aa0a6]">
                Need at least 2 members to form a group. Use &ldquo;Order alone&rdquo; if nobody joined.
              </p>
            )}
          </div>

          {/* Secondary 4-button row: +5 Min | Share | Order alone | X */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={extCount >= MAX_EXTENSIONS || busyAction === "extend"}
              onClick={() => runAction("extend", () => onExtendTime(order))}
              className="flex-1 h-9 px-2 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] text-xs font-medium disabled:opacity-50"
            >
              +5 Min ({extCount}/{MAX_EXTENSIONS})
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="flex-1 h-9 px-2 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] text-xs font-medium inline-flex items-center justify-center gap-1"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copied ? "Copied!" : "Share"}</span>
            </button>

            <button
              type="button"
              disabled={busyAction === "alone"}
              onClick={() =>
                runAction("alone", () =>
                  onOrderAlone({
                    orderId: order.id,
                    groupId: order.groupId,
                    reason: "ordered_alone",
                  })
                )
              }
              className="flex-1 h-9 px-2 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] text-xs font-medium disabled:opacity-50"
            >
              Order alone
            </button>

            <button
              type="button"
              aria-label="Cancel order"
              disabled={busyAction === "cancel"}
              onClick={() =>
                runAction("cancel", () =>
                  onCancelOrder({
                    orderId: order.id,
                    groupId: order.groupId,
                    reason: "cancelled",
                  })
                )
              }
              className="w-9 h-9 rounded-full bg-[#fce8e6] dark:bg-[#5c2b29] text-[#c5221f] dark:text-[#f28b82] flex items-center justify-center shrink-0 hover:opacity-90 disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Non-creator Actions */
        <div className="pt-1">
          {isAcceptedMember ? (
            <button
              type="button"
              onClick={onOpenGroup}
              className="w-full h-10 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] text-xs font-medium hover:bg-[#d2e3fc]"
            >
              Open group
            </button>
          ) : myPendingRequest ? (
            <button
              type="button"
              disabled={busyAction === "withdraw"}
              onClick={() =>
                runAction("withdraw", () => onWithdraw(myPendingRequest.id))
              }
              className="w-full h-10 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-xs font-medium text-[#c5221f] dark:text-[#f28b82] hover:bg-[#fce8e6] dark:hover:bg-[#5c2b29]"
            >
              {busyAction === "withdraw"
                ? "Withdrawing..."
                : `Withdraw request (₹${myPendingRequest.contributionAmount})`}
            </button>
          ) : (
            <button
              type="button"
              disabled={hasActiveGroup}
              onClick={() => onOpenJoin(order)}
              className="w-full h-10 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {hasActiveGroup ? "Already in active group" : "Request to join"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
