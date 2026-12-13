import React, { useMemo, useState } from "react";
import { MapPin, Clock, Users, ArrowRight, X } from "lucide-react";
import {
  MAX_DISTANCE_METERS,
  MIN_CONTRIBUTION,
  PLATFORMS,
  isOrderActive,
} from "../constants/platforms";
import { haversineMeters } from "../services/geo";

function formatRemainingMinutes(expiresAtMs, nowMs) {
  const diff = Math.max(0, (expiresAtMs || 0) - nowMs);
  const mins = Math.ceil(diff / 60000);
  return `${mins}m left`;
}

export default function NearbyOrdersView({
  user,
  locationState,
  onRequestLocation,
  orders,
  myRequests,
  hasActiveGroup,
  onSendJoinRequest,
  onWithdrawRequest,
  onGoToCreate,
  onGoToGroup,
}) {
  const [platformFilter, setPlatformFilter] = useState("all");
  const [joiningOrder, setJoiningOrder] = useState(null);
  const [contributionAmount, setContributionAmount] = useState("50");
  const [itemNote, setItemNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [withdrawingId, setWithdrawingId] = useState("");

  const nowMs = Date.now();

  const nearbyOrders = useMemo(() => {
    if (locationState.status !== "granted" || !locationState.coords) return [];

    return orders
      .filter((order) => isOrderActive(order, nowMs))
      .map((order) => ({
        ...order,
        distanceMeters: haversineMeters(
          locationState.coords.lat,
          locationState.coords.lng,
          order.lat,
          order.lng
        ),
      }))
      .filter((order) => order.distanceMeters <= MAX_DISTANCE_METERS)
      .filter((order) =>
        platformFilter === "all" ? true : order.platform === platformFilter
      );
  }, [orders, locationState, platformFilter, nowMs]);

  const pendingByOrderId = useMemo(() => {
    const map = new Map();
    for (const req of myRequests) {
      if (req.status === "pending" && req.orderId) {
        map.set(req.orderId, req);
      }
    }
    return map;
  }, [myRequests]);

  const handleOpenJoin = (order) => {
    setJoiningOrder(order);
    setContributionAmount("50");
    setItemNote("");
    setError("");
  };

  const handleSubmitJoin = async (e) => {
    e.preventDefault();
    if (!joiningOrder) return;
    setSubmitting(true);
    setError("");
    try {
      await onSendJoinRequest({
        order: joiningOrder,
        input: { contributionAmount, itemNote },
      });
      setJoiningOrder(null);
    } catch (err) {
      setError(err?.message || "Could not send request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (reqId) => {
    setWithdrawingId(reqId);
    try {
      await onWithdrawRequest(reqId);
    } finally {
      setWithdrawingId("");
    }
  };

  if (locationState.status !== "granted") {
    return (
      <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
        <div className="w-11 h-11 rounded-2xl bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] flex items-center justify-center mx-auto mb-4">
          <MapPin className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-medium">Location access required</h2>
        <p className="mt-1.5 text-sm text-[#5f6368] dark:text-[#9aa0a6] max-w-md mx-auto">
          OrderNearMe only shows orders within {MAX_DISTANCE_METERS} meters of your location.
        </p>
        <button
          type="button"
          onClick={onRequestLocation}
          className="mt-5 h-10 px-6 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-sm font-medium"
        >
          Allow location
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Platform Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium tracking-tight">Nearby orders</h2>
          <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] mt-0.5">
            Within {MAX_DISTANCE_METERS}m of your GPS location · Blinkit, Instamart & Zepto only
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setPlatformFilter("all")}
            className={`h-8 px-3.5 rounded-full text-xs font-medium border whitespace-nowrap ${
              platformFilter === "all"
                ? "border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8] dark:border-[#8ab4f8] dark:bg-[#1a73e8]/20 dark:text-[#8ab4f8]"
                : "border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] text-[#5f6368] dark:text-[#9aa0a6]"
            }`}
          >
            All
          </button>
          {PLATFORMS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlatformFilter(p.id)}
              className={`h-8 px-3.5 rounded-full text-xs font-medium border whitespace-nowrap ${
                platformFilter === p.id
                  ? "border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8] dark:border-[#8ab4f8] dark:bg-[#1a73e8]/20 dark:text-[#8ab4f8]"
                  : "border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] text-[#5f6368] dark:text-[#9aa0a6]"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {nearbyOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
          <p className="text-base font-medium">No active orders within {MAX_DISTANCE_METERS}m</p>
          <p className="mt-1 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
            Start an order and people nearby can join to split the delivery fee.
          </p>
          {!hasActiveGroup && (
            <button
              type="button"
              onClick={onGoToCreate}
              className="mt-5 h-10 px-6 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <span>Create order</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {nearbyOrders.map((order) => {
            const platformMeta = PLATFORMS.find((p) => p.id === order.platform);
            const isCreator = order.creatorId === user.uid || order.ownerId === user.uid;
            const isAcceptedMember =
              Array.isArray(order.acceptedRequesterIds) &&
              order.acceptedRequesterIds.includes(user.uid);
            const pendingReq = pendingByOrderId.get(order.id);
            const cartValue = order.currentCart ?? order.myAmount ?? 0;
            const targetCart = order.targetCart ?? cartValue;
            const progressPct = targetCart > 0 ? Math.min(100, Math.round((cartValue / targetCart) * 100)) : 100;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                        style={{
                          backgroundColor: platformMeta?.accent || "#1a73e8",
                          color: platformMeta?.text || "#ffffff",
                        }}
                      >
                        {platformMeta?.name || order.platform}
                      </span>
                      <span className="text-xs text-[#5f6368] dark:text-[#9aa0a6] inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {order.distanceMeters}m away
                      </span>
                      <span className="text-xs text-[#5f6368] dark:text-[#9aa0a6] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatRemainingMinutes(order.expiresAtMs, nowMs)}
                      </span>
                    </div>

                    <p className="mt-2 text-base font-medium">
                      {order.creatorName}
                      {isCreator && (
                        <span className="ml-2 text-xs font-normal text-[#1a73e8] dark:text-[#8ab4f8]">
                          (Your order)
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] truncate">
                      {order.creatorAddress}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold">
                      ₹{cartValue} <span className="text-xs font-normal text-[#5f6368] dark:text-[#9aa0a6]">/ ₹{targetCart}</span>
                    </p>
                    <p className="text-[11px] text-[#5f6368] dark:text-[#9aa0a6] mt-0.5">
                      Delivery fee: ₹{order.deliveryFee ?? 0}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#e8eaed] dark:bg-[#282a2c] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1a73e8] dark:bg-[#8ab4f8]"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {order.note && (
                  <p className="mt-3 text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                    Note: {order.note}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-xs text-[#5f6368] dark:text-[#9aa0a6] inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {order.memberCount || 1} member{(order.memberCount || 1) > 1 ? "s" : ""}
                  </span>

                  {isCreator || isAcceptedMember ? (
                    <button
                      type="button"
                      onClick={onGoToGroup}
                      className="h-9 px-4 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] text-xs font-medium hover:bg-[#d2e3fc]"
                    >
                      Open group
                    </button>
                  ) : pendingReq ? (
                    <button
                      type="button"
                      onClick={() => handleWithdraw(pendingReq.id)}
                      disabled={withdrawingId === pendingReq.id}
                      className="h-9 px-4 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] hover:bg-[#fce8e6] dark:hover:bg-[#5c2b29] text-xs font-medium text-[#c5221f] dark:text-[#f28b82] disabled:opacity-60"
                    >
                      {withdrawingId === pendingReq.id
                        ? "Withdrawing..."
                        : `Withdraw (₹${pendingReq.contributionAmount})`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={hasActiveGroup}
                      onClick={() => handleOpenJoin(order)}
                      className="h-9 px-4 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {hasActiveGroup ? "In active group" : "Request to join"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Join Request Modal */}
      {joiningOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[420px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium">Request to join</h3>
              <button
                type="button"
                onClick={() => setJoiningOrder(null)}
                className="p-1.5 rounded-full text-[#5f6368] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] mb-4">
              Joining <span className="font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">{joiningOrder.creatorName}</span>'s {joiningOrder.platform} order ({joiningOrder.distanceMeters}m away).
            </p>

            <form onSubmit={handleSubmitJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                  Your cart amount (₹, min ₹{MIN_CONTRIBUTION})
                </label>
                <input
                  type="number"
                  min={MIN_CONTRIBUTION}
                  value={contributionAmount}
                  onChange={(e) => setContributionAmount(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                  Item note (optional)
                </label>
                <input
                  type="text"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  placeholder="e.g. Milk & bread"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8]"
                />
              </div>

              {error && (
                <p className="text-xs text-[#c5221f] dark:text-[#f28b82]">{error}</p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setJoiningOrder(null)}
                  className="flex-1 h-10 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-10 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium disabled:opacity-60"
                >
                  {submitting ? "Sending..." : "Send request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
