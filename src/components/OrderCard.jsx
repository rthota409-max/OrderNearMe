import React, { useEffect, useRef, useState } from "react";
import {
  Clock,
  MapPin,
  Share2,
  X,
  Check,
  CheckCheck,
  AlertTriangle,
  MessageSquare,
  LogOut,
  UserMinus,
} from "lucide-react";
import {
  canFormGroup,
  formatPlatformName,
  getCurrentCartAmount,
  getRemainingAmount,
  getScheduledOrderState,
  getTargetAmount,
  MAX_EXTENSIONS,
  MAX_SEATS,
  PLATFORMS,
} from "../constants/platforms";
import { fetchUserGender } from "../services/userService";
import { createNotification } from "../services/notificationService";
import UserRatingBadge from "./UserRatingBadge";

const PLATFORM_ACCENT_BORDERS = {
  blinkit: "#F59E0B",
  instamart: "#EA580C",
  zepto: "#7C3AED",
};

const CANCEL_REASONS = [
  "Changed my mind",
  "Items out of stock",
  "Taking too long",
];

function formatCountdown(expiresAtMs, nowMs) {
  const diffSec = Math.max(0, Math.floor(((expiresAtMs || 0) - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function OrderCard({
  order,
  user,
  groupMembers = [],
  pendingRequests = [],
  myPendingRequest = null,
  myAcceptedRequest = null,
  hasActiveGroup = false,
  onOpenJoin,
  onWithdraw,
  onRespondRequest,
  onCloseAndFormGroup,
  onExtendTime,
  onOrderAlone,
  onCancelOrder,
  onRemoveMember,
  onLeaveOrder,
  onOrderExpired,
  onOpenGroup,
}) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [busyAction, setBusyAction] = useState("");
  const [copied, setCopied] = useState(false);
  const [fallbackHostGender, setFallbackHostGender] = useState("");
  const [fallbackReqGenders, setFallbackReqGenders] = useState({});
  const [actionError, setActionError] = useState("");

  // Confirmation modals
  const [cancelModalMode, setCancelModalMode] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNote, setCancelNote] = useState("");
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const expiredTriggeredRef = useRef(false);
  const twoMinWarningSentRef = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hostUid = order.creatorId || order.ownerId;
  const isCreator = hostUid === user.uid;
  const isAcceptedMember =
    Array.isArray(order.acceptedRequesterIds) &&
    order.acceptedRequesterIds.includes(user.uid);

  // Trigger 2-minute warning notification to Host before open order expires
  useEffect(() => {
    if (
      isCreator &&
      !twoMinWarningSentRef.current &&
      typeof order.expiresAtMs === "number" &&
      order.status === "open"
    ) {
      const msLeft = order.expiresAtMs - nowMs;
      if (msLeft > 0 && msLeft <= 2 * 60 * 1000) {
        twoMinWarningSentRef.current = true;
        const storageKey = `onm_2m_warn_${order.id}`;
        let alreadySent = false;
        try {
          alreadySent = localStorage.getItem(storageKey) === "1";
          if (!alreadySent) localStorage.setItem(storageKey, "1");
        } catch {
          // Ignore storage error
        }
        if (!alreadySent) {
          const pLabel = formatPlatformName(order.platform);
          createNotification({
            recipientId: hostUid,
            title: `2 minutes left · ${pLabel} order`,
            body: "Your open order request is about to expire. Extend by +5 Min or form your group.",
            type: "timer_warning",
            tag: `timer-2m-${order.id}`,
            deepLink: "/?tab=request",
          }).catch(() => {});
        }
      }
    }
  }, [isCreator, nowMs, order.expiresAtMs, order.id, order.platform, order.status, hostUid]);

  // Trigger safe 00:00 timer expiry once on the host's client
  useEffect(() => {
    if (
      isCreator &&
      !expiredTriggeredRef.current &&
      typeof order.expiresAtMs === "number" &&
      nowMs >= order.expiresAtMs &&
      order.status !== "matched" &&
      onOrderExpired
    ) {
      expiredTriggeredRef.current = true;
      onOrderExpired({ order, pendingRequests });
    }
  }, [isCreator, nowMs, order, pendingRequests, onOrderExpired]);

  useEffect(() => {
    let active = true;
    const direct = order.hostGender || order.creatorGender || "";
    if (!direct && hostUid) {
      fetchUserGender(hostUid).then((g) => {
        if (active && g) setFallbackHostGender(g);
      });
    }
    return () => {
      active = false;
    };
  }, [order.hostGender, order.creatorGender, hostUid]);

  const acceptedJoiners = (groupMembers || []).filter(
    (m) => m && m.uid && m.uid !== hostUid && m.role !== "creator"
  );

  useEffect(() => {
    let active = true;
    const missingFromReq = pendingRequests
      .filter((r) => !r.requesterGender && r.requesterId && !fallbackReqGenders[r.requesterId])
      .map((r) => r.requesterId);
    const missingFromAccepted = acceptedJoiners
      .filter((m) => !m.gender && m.uid && !fallbackReqGenders[m.uid])
      .map((m) => m.uid);
    const allMissing = Array.from(new Set([...missingFromReq, ...missingFromAccepted]));
    if (allMissing.length === 0) return;

    Promise.all(allMissing.map(async (uid) => [uid, await fetchUserGender(uid)])).then(
      (entries) => {
        if (!active) return;
        const updates = {};
        for (const [uid, g] of entries) {
          if (g) updates[uid] = g;
        }
        if (Object.keys(updates).length > 0) {
          setFallbackReqGenders((prev) => ({ ...prev, ...updates }));
        }
      }
    );

    return () => {
      active = false;
    };
  }, [pendingRequests, acceptedJoiners, fallbackReqGenders]);

  const platformMeta = PLATFORMS.find((p) => p.id === order.platform);
  const memberCount = order.memberCount || 1;
  const hasGroupMembers = canFormGroup(memberCount);
  const schedState = getScheduledOrderState(order, nowMs);
  const isScheduled = schedState.isScheduled;
  const beforeScheduledWindow = schedState.isBeforeLastHour;
  const scheduledLabel = schedState.formattedDateTime;
  const scheduledLockClose =
    isScheduled &&
    hasGroupMembers &&
    typeof schedState.targetTime === "number" &&
    nowMs < schedState.targetTime;
  const targetCart = getTargetAmount(order);
  const acceptedCart = getCurrentCartAmount(order);
  const needed = getRemainingAmount(order);
  const progressPct =
    targetCart > 0
      ? Math.min(100, Math.round((acceptedCart / targetCart) * 100))
      : 100;
  const extCount = order.extensionCount || 0;
  const avatarLetter = (order.creatorName || "U")[0].toUpperCase();

  const myJoinedMember = (groupMembers || []).find((m) => m?.uid === user.uid);
  const myJoinedAmount =
    myJoinedMember?.amount ?? myAcceptedRequest?.contributionAmount ?? 0;

  const acceptedJoinersCount = Math.max(
    acceptedJoiners.length,
    Math.max(0, memberCount - 1)
  );
  const acceptedJoinersCart = Math.max(
    0,
    acceptedCart - (order.myAmount || 0)
  );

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
    setActionError("");
    try {
      await fn();
    } catch (err) {
      setActionError(err?.message || "Action failed.");
    } finally {
      setBusyAction("");
    }
  };

  const handleClickCancelOrAlone = (mode) => {
    if (mode === "ordered_alone" && hasGroupMembers) return;
    if (memberCount >= 2 || pendingRequests.length > 0) {
      setCancelReason("");
      setCancelNote("");
      setCancelModalMode(mode);
      return;
    }
    if (mode === "ordered_alone") {
      runAction("alone", () =>
        onOrderAlone({
          orderId: order.id,
          groupId: order.groupId,
          reason: "ordered_alone",
        })
      );
    } else {
      runAction("cancel", () =>
        onCancelOrder({
          order,
          pendingRequests,
          reason: "",
          note: "",
          mode: "cancelled",
        })
      );
    }
  };

  const handleConfirmCancelModal = async () => {
    const mode = cancelModalMode;
    await runAction(mode === "ordered_alone" ? "alone" : "cancel", async () => {
      await onCancelOrder({
        order,
        pendingRequests,
        reason: cancelReason,
        note: cancelNote,
        mode,
      });
      setCancelModalMode(null);
    });
  };

  const accentColor = PLATFORM_ACCENT_BORDERS[order.platform] || "#1A73E8";

  return (
    <div
      className="rounded-2xl border border-slate-200/80 border-l-4 bg-white/95 backdrop-blur-md shadow-[0_8px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_32px_rgba(15,23,42,0.09)] transition-shadow p-5 sm:p-6 space-y-4"
      style={{ borderLeftColor: accentColor }}
    >
      {/* Top Row: Platform + Seats + Mode | Countdown */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className="px-3 py-1 rounded-full text-xs font-semibold shadow-sm"
            style={{
              backgroundColor: platformMeta?.accent || "#1A73E8",
              color: platformMeta?.text || "#ffffff",
            }}
          >
            {platformMeta?.name || order.platform}
          </span>

          <span className="px-2.5 py-1 rounded-full border border-slate-200/80 bg-[#F8FAFC] text-xs font-semibold tabular-nums text-[#0F172A]">
            Seats {memberCount}/{MAX_SEATS}
          </span>

          <span className="px-2.5 py-1 rounded-full border border-slate-200/80 bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
            Meet &amp; Order
          </span>

          {isScheduled && (
            <span className="px-2.5 py-1 rounded-full border border-blue-200/80 bg-[#E8F0FE] text-xs font-semibold text-[#1967D2]">
              Scheduled · {scheduledLabel}
            </span>
          )}
        </div>

        {isScheduled && beforeScheduledWindow ? (
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-[#475569] text-[11px] font-medium">
            Requests open at {schedState.formattedRequestsOpenAt}
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-full bg-[#E8F0FE] text-[#1967D2] text-xs font-bold tabular-nums inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {formatCountdown(schedState.targetTime || order.expiresAtMs, nowMs)}
          </span>
        )}
      </div>

      {/* Creator Row: Avatar + Name + Rating + Gender + Address */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center font-semibold text-sm shrink-0">
          {avatarLetter}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm sm:text-base font-semibold text-[#0F172A] truncate">
              {order.creatorName}
            </p>
            <UserRatingBadge uid={hostUid} />
            {(order.hostGender || order.creatorGender || fallbackHostGender) && (
              <span className="px-2 py-0.5 rounded-full border border-slate-200/80 bg-[#F8FAFC] text-[11px] font-medium text-[#475569]">
                {order.hostGender || order.creatorGender || fallbackHostGender}
              </span>
            )}
          </div>
          <p className="text-xs text-[#475569] flex items-center gap-1 truncate mt-0.5">
            <MapPin className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
            <span className="truncate">{order.creatorAddress}</span>
            {typeof order.distanceMeters === "number" && (
              <span className="shrink-0 text-[#94A3B8]">· {order.distanceMeters}m away</span>
            )}
          </p>
        </div>
      </div>

      {/* Cart Progress Box: Target | Needed / Progress / Current Cart */}
      <div className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC]/90 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="text-[#64748B]">
            Target:{" "}
            <strong className="font-bold tabular-nums text-[#0F172A]">
              ₹{targetCart}
            </strong>
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] text-xs font-bold tabular-nums">
            {needed > 0 ? `₹${needed} needed` : "Target reached!"}
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-200/90 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1A73E8] to-[#16A34A] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span>
            Current Cart:{" "}
            <strong className="font-bold tabular-nums text-[#0F172A]">
              ₹{acceptedCart}
            </strong>
            <span className="ml-1.5 text-[11px] tabular-nums text-[#64748B]">
              ({progressPct}%)
            </span>
          </span>
          {typeof order.maxCap === "number" && (
            <span className="tabular-nums text-[#64748B]">Max Cap: ₹{order.maxCap}</span>
          )}
        </div>
      </div>

      {order.note && (
        <p className="text-xs text-[#475569] px-1">
          {order.note}
        </p>
      )}

      {actionError && (
        <div className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-xs text-[#DC2626]">
          {actionError}
        </div>
      )}

      {/* Creator View: Accepted Members + Pending Requests + Action Buttons */}
      {isCreator ? (
        <div className="space-y-3 pt-1">
          {/* Accepted Members Section */}
          {acceptedJoiners.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F172A]">
                Accepted Members ({acceptedJoiners.length})
              </p>
              {acceptedJoiners.map((member) => {
                const gender = member.gender || fallbackReqGenders[member.uid];
                return (
                  <div
                    key={member.uid}
                    className="rounded-xl border border-[#16A34A]/25 bg-[#DCFCE7]/40 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs sm:text-sm font-semibold text-[#0F172A] truncate">
                          {member.name}
                        </p>
                        <UserRatingBadge uid={member.uid} />
                        {gender && (
                          <span className="px-2 py-0.5 rounded-full border border-slate-200/80 bg-white text-[10px] font-medium text-[#475569]">
                            {gender}
                          </span>
                        )}
                        <span className="text-xs sm:text-sm font-semibold text-[#16A34A]">
                          · ₹{member.amount}
                        </span>
                      </div>
                      {(member.address || member.itemNote) && (
                        <p className="text-xs text-[#475569] truncate">
                          {member.address}
                          {member.itemNote ? ` · ${member.itemNote}` : ""}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setMemberToRemove(member)}
                      className="h-8 px-3 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#DC2626] hover:bg-[#FEE2E2] inline-flex items-center gap-1 shrink-0"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pending Requests Section */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#0F172A]">
              Pending Requests
              {pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ""}
            </p>

            {pendingRequests.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">
                No pending requests yet.
              </p>
            ) : (
              pendingRequests.map((req) => {
                const remainingCap =
                  typeof order.maxCap === "number"
                    ? Math.max(0, order.maxCap - acceptedCart)
                    : null;
                const exceedsMaxCap =
                  remainingCap !== null &&
                  (req.contributionAmount || 0) > remainingCap;

                return (
                  <div
                    key={req.id}
                    className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs sm:text-sm font-semibold text-[#0F172A] truncate">
                          {req.requesterName}
                        </p>
                        <UserRatingBadge uid={req.requesterId} />
                        {(req.requesterGender ||
                          fallbackReqGenders[req.requesterId]) && (
                          <span className="px-2 py-0.5 rounded-full border border-slate-200/80 bg-white text-[10px] font-medium text-[#475569]">
                            {req.requesterGender ||
                              fallbackReqGenders[req.requesterId]}
                          </span>
                        )}
                        <span className="text-xs sm:text-sm font-semibold text-[#1A73E8]">
                          · ₹{req.contributionAmount}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] truncate">
                        {req.requesterAddress}
                        {req.itemNote ? ` · ${req.itemNote}` : ""}
                      </p>
                      {exceedsMaxCap && (
                        <p className="text-[11px] text-[#DC2626] mt-0.5">
                          Exceeds Max Cap (₹{remainingCap} remaining)
                        </p>
                      )}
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
                        className="h-8 px-3 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#DC2626] hover:bg-[#FEE2E2] inline-flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          exceedsMaxCap || busyAction === `accept-${req.id}`
                        }
                        onClick={() =>
                          runAction(`accept-${req.id}`, () =>
                            onRespondRequest({ req, decision: "accepted" })
                          )
                        }
                        className="h-8 px-3 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Primary full-width CTA: Close & Form Group */}
          <div className="space-y-1.5">
            <button
              type="button"
              disabled={!hasGroupMembers || scheduledLockClose || busyAction === "form-group"}
              onClick={() =>
                runAction("form-group", () =>
                  onCloseAndFormGroup({
                    orderId: order.id,
                    groupId: order.groupId,
                    memberCount,
                  })
                )
              }
              className="w-full h-11 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold shadow-sm inline-flex items-center justify-center gap-2 disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed"
            >
              <CheckCheck className="w-4 h-4" />
              <span>
                {busyAction === "form-group"
                  ? "Opening group..."
                  : "Close & Form Group"}
              </span>
            </button>
            {scheduledLockClose ? (
              <p className="text-[11px] text-center text-[#1967D2] font-medium">
                Available at scheduled time ({scheduledLabel})
              </p>
            ) : !hasGroupMembers ? (
              <p className="text-[11px] text-center text-[#94A3B8]">
                Need at least 2 members to form a group. Use &ldquo;Order
                alone&rdquo; if nobody joined.
              </p>
            ) : null}
          </div>

          {/* Secondary 4-button row: +5 Min | Share | Order alone | X */}
          <div className="flex items-center gap-2">
            {!isScheduled && (
              <button
                type="button"
                disabled={extCount >= MAX_EXTENSIONS || busyAction === "extend"}
                onClick={() => runAction("extend", () => onExtendTime(order))}
                className="flex-1 h-9 px-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#475569] disabled:opacity-50"
              >
                +5 Min ({extCount}/{MAX_EXTENSIONS})
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="flex-1 h-9 px-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#475569] inline-flex items-center justify-center gap-1"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copied ? "Copied!" : "Share"}</span>
            </button>

            <button
              type="button"
              disabled={hasGroupMembers || scheduledLockClose || busyAction === "alone"}
              title={
                scheduledLockClose
                  ? `Cannot close early before ${scheduledLabel}`
                  : hasGroupMembers
                  ? "Cannot order alone after accepting members"
                  : "Close and order alone"
              }
              onClick={() => handleClickCancelOrAlone("ordered_alone")}
              className="flex-1 h-9 px-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#475569] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Order alone
            </button>

            <button
              type="button"
              aria-label="Cancel order"
              disabled={scheduledLockClose || busyAction === "cancel"}
              title={
                scheduledLockClose
                  ? `Cannot cancel scheduled group before ${scheduledLabel}`
                  : "Cancel order"
              }
              onClick={() => handleClickCancelOrAlone("cancelled")}
              className="w-9 h-9 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0 hover:bg-[#fecaca] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Non-creator Actions */
        <div className="pt-1 space-y-2.5">
          {isAcceptedMember ? (
            <>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#DCFCE7] text-[#16A34A] text-xs font-semibold">
                <span>Joined · Accepted ✓</span>
                {myJoinedAmount > 0 && <span>Your cart: ₹{myJoinedAmount}</span>}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenGroup}
                  className="flex-1 h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm inline-flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Open Group Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLeaveConfirm(true)}
                  className="h-10 px-4 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#DC2626] hover:bg-[#FEE2E2] inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Leave Order</span>
                </button>
              </div>
            </>
          ) : myPendingRequest ? (
            <button
              type="button"
              disabled={busyAction === "withdraw"}
              onClick={() =>
                runAction("withdraw", () => onWithdraw(myPendingRequest.id))
              }
              className="w-full h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#DC2626] hover:bg-[#FEE2E2]"
            >
              {busyAction === "withdraw"
                ? "Withdrawing..."
                : `Withdraw request (₹${myPendingRequest.contributionAmount})`}
            </button>
          ) : (
            <button
              type="button"
              disabled={hasActiveGroup || beforeScheduledWindow}
              onClick={() => onOpenJoin(order)}
              className="w-full h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm disabled:bg-slate-200 disabled:text-slate-600 disabled:shadow-none disabled:cursor-not-allowed"
            >
              {beforeScheduledWindow
                ? `Requests open 1 hr before (${schedState.formattedRequestsOpenAt})`
                : hasActiveGroup
                ? "Already in active group"
                : "Request to join"}
            </button>
          )}
        </div>
      )}

      {/* Cancel Order / Group Confirmation Modal */}
      {cancelModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[410px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  {memberCount >= 2 ? "Cancel group order?" : "Cancel order?"}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {memberCount >= 2
                    ? `${acceptedJoinersCount} member(s) have already joined this order (₹${acceptedJoinersCart}). Cancelling will dissolve the group and notify all members.`
                    : `${pendingRequests.length} pending request(s) will be cancelled and notified.`}
                </p>
              </div>
            </div>

            {memberCount >= 2 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {CANCEL_REASONS.map((reason) => {
                    const selected = cancelReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setCancelReason(reason)}
                        className={`px-3 py-1 rounded-full border text-xs font-medium ${
                          selected
                            ? "border-[#DC2626] bg-[#FEE2E2] text-[#DC2626]"
                            : "border-slate-200 bg-[#F8FAFC] text-[#475569]"
                        }`}
                      >
                        {reason}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={cancelNote}
                  onChange={(e) => setCancelNote(e.target.value)}
                  placeholder="Optional note for members..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1A73E8]"
                />
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCancelModalMode(null)}
                className="flex-1 h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
              >
                Keep order
              </button>
              <button
                type="button"
                disabled={busyAction === "cancel" || busyAction === "alone"}
                onClick={handleConfirmCancelModal}
                className="flex-1 h-10 rounded-full bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs font-medium disabled:opacity-60"
              >
                {memberCount >= 2 ? "Confirm Cancel Group" : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Accepted Member Confirmation Modal */}
      {memberToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[380px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-[#0F172A]">
              Remove {memberToRemove.name}?
            </h3>
            <p className="text-xs text-[#475569]">
              They will be notified and their ₹{memberToRemove.amount} cart
              amount will be deducted from the order.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMemberToRemove(null)}
                className="flex-1 h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction === "remove-member"}
                onClick={() =>
                  runAction("remove-member", async () => {
                    await onRemoveMember({ order, member: memberToRemove });
                    setMemberToRemove(null);
                  })
                }
                className="flex-1 h-10 rounded-full bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs font-medium disabled:opacity-60"
              >
                {busyAction === "remove-member" ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Order Confirmation Modal (Joiner) */}
      {showLeaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[380px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-[#0F172A]">Leave this order?</h3>
            <p className="text-xs text-[#475569]">
              The host will be notified and your ₹{myJoinedAmount} contribution
              will be removed from the cart.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="flex-1 h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
              >
                Stay
              </button>
              <button
                type="button"
                disabled={busyAction === "leave-order"}
                onClick={() =>
                  runAction("leave-order", async () => {
                    await onLeaveOrder({
                      order,
                      myAmount: myJoinedAmount,
                      myAcceptedRequest,
                    });
                    setShowLeaveConfirm(false);
                  })
                }
                className="flex-1 h-10 rounded-full bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs font-medium disabled:opacity-60"
              >
                {busyAction === "leave-order" ? "Leaving..." : "Leave Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
