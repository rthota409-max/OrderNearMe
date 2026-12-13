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
  MAX_EXTENSIONS,
  MAX_SEATS,
  PLATFORMS,
} from "../constants/platforms";
import { fetchUserGender } from "../services/userService";
import UserRatingBadge from "./UserRatingBadge";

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
  const [cancelModalMode, setCancelModalMode] = useState(null); // null | "cancelled" | "ordered_alone"
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNote, setCancelNote] = useState("");
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const expiredTriggeredRef = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hostUid = order.creatorId || order.ownerId;
  const isCreator = hostUid === user.uid;
  const isAcceptedMember =
    Array.isArray(order.acceptedRequesterIds) &&
    order.acceptedRequesterIds.includes(user.uid);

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
  }, [
    isCreator,
    nowMs,
    order,
    pendingRequests,
    onOrderExpired,
  ]);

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
  const targetCart = order.targetCart || order.myAmount || 0;
  const acceptedCart =
    order.acceptedCartValue ?? order.currentCart ?? order.myAmount ?? 0;
  const needed = Math.max(0, targetCart - acceptedCart);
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

      {/* Creator Row: Avatar + Name + Rating + Gender + Address */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] flex items-center justify-center font-semibold text-sm shrink-0">
          {avatarLetter}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm sm:text-base font-medium truncate">
              {order.creatorName}
            </p>
            <UserRatingBadge uid={hostUid} />
            {(order.hostGender || order.creatorGender || fallbackHostGender) && (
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

      {/* Cart Progress Box: Target | Needed / Progress / Current Cart */}
      <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="text-[#5f6368] dark:text-[#9aa0a6]">
            Target:{" "}
            <strong className="font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">
              ₹{targetCart}
            </strong>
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
            Current Cart:{" "}
            <strong className="font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">
              ₹{acceptedCart}
            </strong>
          </span>
          {typeof order.maxCap === "number" && (
            <span>Max Cap: ₹{order.maxCap}</span>
          )}
        </div>
      </div>

      {order.note && (
        <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] px-1">
          {order.note}
        </p>
      )}

      {actionError && (
        <div className="rounded-xl bg-[#fce8e6] dark:bg-[#5c2b29] px-3 py-2 text-xs text-[#c5221f] dark:text-[#f28b82]">
          {actionError}
        </div>
      )}

      {/* Creator View: Accepted Members + Pending Requests + Action Buttons */}
      {isCreator ? (
        <div className="space-y-3 pt-1">
          {/* Accepted Members Section */}
          {acceptedJoiners.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">
                Accepted Members ({acceptedJoiners.length})
              </p>
              {acceptedJoiners.map((member) => {
                const gender = member.gender || fallbackReqGenders[member.uid];
                return (
                  <div
                    key={member.uid}
                    className="rounded-xl border border-[#c4eed0] dark:border-[#1e4620] bg-white dark:bg-[#131314] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs sm:text-sm font-medium truncate">
                          {member.name}
                        </p>
                        <UserRatingBadge uid={member.uid} />
                        {gender && (
                          <span className="px-2 py-0.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] text-[10px] font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                            {gender}
                          </span>
                        )}
                        <span className="text-xs sm:text-sm font-medium text-[#188038] dark:text-[#81c995]">
                          · ₹{member.amount}
                        </span>
                      </div>
                      {(member.address || member.itemNote) && (
                        <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] truncate">
                          {member.address}
                          {member.itemNote ? ` · ${member.itemNote}` : ""}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setMemberToRemove(member)}
                      className="h-8 px-3 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium text-[#c5221f] dark:text-[#f28b82] hover:bg-[#fce8e6] dark:hover:bg-[#5c2b29] inline-flex items-center gap-1 shrink-0"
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
            <p className="text-xs font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">
              Pending Requests
              {pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ""}
            </p>

            {pendingRequests.length === 0 ? (
              <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">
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
                    className="rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs sm:text-sm font-medium truncate">
                          {req.requesterName}
                        </p>
                        <UserRatingBadge uid={req.requesterId} />
                        {(req.requesterGender ||
                          fallbackReqGenders[req.requesterId]) && (
                          <span className="px-2 py-0.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] text-[10px] font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                            {req.requesterGender ||
                              fallbackReqGenders[req.requesterId]}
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
                      {exceedsMaxCap && (
                        <p className="text-[11px] text-[#d93025] dark:text-[#f28b82] mt-0.5">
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
                        className="h-8 px-3 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium text-[#c5221f] dark:text-[#f28b82] hover:bg-[#fce8e6] dark:hover:bg-[#5c2b29] inline-flex items-center gap-1"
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
                        className="h-8 px-3 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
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
                {busyAction === "form-group"
                  ? "Opening group..."
                  : "Close & Form Group"}
              </span>
            </button>
            {!hasGroupMembers && (
              <p className="text-[11px] text-center text-[#5f6368] dark:text-[#9aa0a6]">
                Need at least 2 members to form a group. Use &ldquo;Order
                alone&rdquo; if nobody joined.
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
              disabled={hasGroupMembers || busyAction === "alone"}
              title={
                hasGroupMembers
                  ? "Cannot order alone after accepting members"
                  : "Close and order alone"
              }
              onClick={() => handleClickCancelOrAlone("ordered_alone")}
              className="flex-1 h-9 px-2 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Order alone
            </button>

            <button
              type="button"
              aria-label="Cancel order"
              disabled={busyAction === "cancel"}
              onClick={() => handleClickCancelOrAlone("cancelled")}
              className="w-9 h-9 rounded-full bg-[#fce8e6] dark:bg-[#5c2b29] text-[#c5221f] dark:text-[#f28b82] flex items-center justify-center shrink-0 hover:opacity-90 disabled:opacity-50"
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
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#e6f4ea] dark:bg-[#1e4620] text-[#137333] dark:text-[#81c995] text-xs font-medium">
                <span>Joined · Accepted ✓</span>
                {myJoinedAmount > 0 && <span>Your cart: ₹{myJoinedAmount}</span>}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenGroup}
                  className="flex-1 h-10 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Open Group Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLeaveConfirm(true)}
                  className="h-10 px-4 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-xs font-medium text-[#c5221f] dark:text-[#f28b82] hover:bg-[#fce8e6] dark:hover:bg-[#5c2b29] inline-flex items-center gap-1.5"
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

      {/* Cancel Order / Group Confirmation Modal */}
      {cancelModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[410px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#d93025] dark:text-[#f28b82] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-medium">
                  {memberCount >= 2 ? "Cancel group order?" : "Cancel order?"}
                </h3>
                <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] mt-1">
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
                            ? "border-[#d93025] bg-[#fce8e6] text-[#c5221f] dark:border-[#f28b82] dark:bg-[#5c2b29] dark:text-[#f28b82]"
                            : "border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-[#5f6368] dark:text-[#9aa0a6]"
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
                  className="w-full h-10 px-3 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-xs focus:outline-none focus:border-[#1a73e8]"
                />
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCancelModalMode(null)}
                className="flex-1 h-10 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
              >
                Keep order
              </button>
              <button
                type="button"
                disabled={busyAction === "cancel" || busyAction === "alone"}
                onClick={handleConfirmCancelModal}
                className="flex-1 h-10 rounded-full bg-[#d93025] hover:bg-[#b3261e] text-white text-xs font-medium disabled:opacity-60"
              >
                {memberCount >= 2 ? "Confirm Cancel Group" : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Accepted Member Confirmation Modal */}
      {memberToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[380px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] p-6 shadow-xl space-y-4">
            <h3 className="text-base font-medium">
              Remove {memberToRemove.name}?
            </h3>
            <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">
              They will be notified and their ₹{memberToRemove.amount} cart
              amount will be deducted from the order.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMemberToRemove(null)}
                className="flex-1 h-10 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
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
                className="flex-1 h-10 rounded-full bg-[#d93025] hover:bg-[#b3261e] text-white text-xs font-medium disabled:opacity-60"
              >
                {busyAction === "remove-member" ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Order Confirmation Modal (Joiner) */}
      {showLeaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[380px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] p-6 shadow-xl space-y-4">
            <h3 className="text-base font-medium">Leave this order?</h3>
            <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">
              The host will be notified and your ₹{myJoinedAmount} contribution
              will be removed from the cart.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="flex-1 h-10 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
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
                className="flex-1 h-10 rounded-full bg-[#d93025] hover:bg-[#b3261e] text-white text-xs font-medium disabled:opacity-60"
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
