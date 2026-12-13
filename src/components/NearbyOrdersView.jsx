import React, { useEffect, useMemo, useState } from "react";
import { MapPin, ArrowRight, X, Radar } from "lucide-react";
import {
  getScheduledOrderState,
  MAX_DISTANCE_METERS,
  MIN_CONTRIBUTION,
  PLATFORMS,
  isOrderActive,
} from "../constants/platforms";
import { haversineMeters } from "../services/geo";
import OrderCard from "./OrderCard";

const PLATFORM_DOT_COLORS = {
  blinkit: "#F59E0B",
  instamart: "#F97316",
  zepto: "#9333EA",
};

export default function NearbyOrdersView({
  user,
  locationState,
  onRequestLocation,
  orders,
  myGroups = [],
  myRequests,
  incomingRequests,
  hasActiveGroup,
  onSendJoinRequest,
  onWithdrawRequest,
  onRespondRequest,
  onCloseAndFormGroup,
  onExtendTime,
  onOrderAlone,
  onCancelOrder,
  onRemoveMember,
  onLeaveOrder,
  onOrderExpired,
  onGoToCreate,
  onGoToGroup,
}) {
  const [platformFilter, setPlatformFilter] = useState("all");
  const [joiningOrder, setJoiningOrder] = useState(null);
  const [contributionAmount, setContributionAmount] = useState("50");
  const [itemNote, setItemNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 10000);
    return () => clearInterval(interval);
  }, []);

  const allActiveWithDistance = useMemo(() => {
    if (locationState.status !== "granted" || !locationState.coords) return [];

    return orders
      .filter((order) => isOrderActive(order, nowMs) && order.status !== "matched")
      .map((order) => ({
        ...order,
        distanceMeters: haversineMeters(
          locationState.coords.lat,
          locationState.coords.lng,
          order.lat,
          order.lng
        ),
      }));
  }, [orders, locationState, nowMs]);

  const allNearbyActiveOrders = useMemo(() => {
    return allActiveWithDistance.filter(
      (order) => order.distanceMeters <= MAX_DISTANCE_METERS
    );
  }, [allActiveWithDistance]);

  const nearestOutsideOrder = useMemo(() => {
    const outside = allActiveWithDistance
      .filter((o) => o.distanceMeters > MAX_DISTANCE_METERS && o.distanceMeters <= 2000)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
    return outside[0] || null;
  }, [allActiveWithDistance]);

  const counts = useMemo(() => {
    const map = { all: allNearbyActiveOrders.length, blinkit: 0, instamart: 0, zepto: 0 };
    for (const o of allNearbyActiveOrders) {
      if (o.platform in map) {
        map[o.platform] += 1;
      }
    }
    return map;
  }, [allNearbyActiveOrders]);

  const nearbyOrders = useMemo(() => {
    return allNearbyActiveOrders.filter((order) =>
      platformFilter === "all" ? true : order.platform === platformFilter
    );
  }, [allNearbyActiveOrders, platformFilter]);

  const pendingByOrderId = useMemo(() => {
    const map = new Map();
    for (const req of myRequests) {
      if (req.status === "pending" && req.orderId) {
        map.set(req.orderId, req);
      }
    }
    return map;
  }, [myRequests]);

  const acceptedByOrderId = useMemo(() => {
    const map = new Map();
    for (const req of myRequests) {
      if (req.status === "accepted" && req.orderId) {
        map.set(req.orderId, req);
      }
    }
    return map;
  }, [myRequests]);

  const groupMembersByOrderId = useMemo(() => {
    const map = new Map();
    for (const g of myGroups) {
      if (g.orderId && Array.isArray(g.members)) {
        map.set(g.orderId, g.members);
      }
    }
    return map;
  }, [myGroups]);

  const handleOpenJoin = (order) => {
    if (!order || order.creatorId === user.uid || order.ownerId === user.uid) {
      return;
    }
    if (getScheduledOrderState(order, nowMs).isBeforeLastHour) {
      return;
    }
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

  if (locationState.status !== "granted") {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center mx-auto mb-4">
          <MapPin className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-semibold text-[#0F172A]">Location access required</h2>
        <p className="mt-1.5 text-sm text-[#475569] max-w-md mx-auto">
          OrderNearMe only shows orders within {MAX_DISTANCE_METERS} meters of your location.
        </p>
        <button
          type="button"
          onClick={onRequestLocation}
          className="mt-5 h-10 px-6 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-sm font-medium shadow-sm hover:-translate-y-0.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
        >
          Allow location
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Live Platform Filter Pills */}
      <div className="flex items-center flex-wrap gap-2 py-0.5">
        <button
          type="button"
          onClick={() => setPlatformFilter("all")}
          className={`h-8 px-3.5 rounded-full text-xs font-medium border whitespace-nowrap inline-flex items-center gap-1.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
            platformFilter === "all"
              ? "border-[#1A73E8]/30 bg-[#E8F0FE] text-[#1967D2] shadow-sm"
              : "border-slate-200/80 bg-white/80 backdrop-blur-md text-[#475569] hover:bg-white"
          }`}
        >
          <span>All ({counts.all})</span>
        </button>
        {PLATFORMS.map((p) => {
          const count = counts[p.id] || 0;
          const active = platformFilter === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlatformFilter(p.id)}
              className={`h-8 px-3.5 rounded-full text-xs font-medium border whitespace-nowrap inline-flex items-center gap-1.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                active
                  ? "border-[#1A73E8]/30 bg-[#E8F0FE] text-[#1967D2] shadow-sm"
                  : count > 0
                  ? "border-blue-100 bg-white/90 backdrop-blur-md text-[#0F172A] shadow-sm hover:bg-white"
                  : "border-slate-200/80 bg-white/70 backdrop-blur-md text-[#475569] hover:bg-white"
              }`}
            >
              {count > 0 && (
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: PLATFORM_DOT_COLORS[p.id] || "#1A73E8" }}
                />
              )}
              <span>
                {p.name} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Orders List */}
      {nearbyOrders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center mx-auto mb-4">
            <Radar className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-[#0F172A]">
            No nearby order requests within {MAX_DISTANCE_METERS}m
          </p>
          <p className="mt-1.5 text-sm text-[#475569]">
            Start an order and people nearby can join to hit the target cart faster.
          </p>
          {nearestOutsideOrder && (
            <p className="mt-2.5 text-xs font-medium text-[#1967D2] bg-[#E8F0FE]/80 rounded-xl px-3 py-2 max-w-sm mx-auto">
              1 active order is ~{nearestOutsideOrder.distanceMeters}m away (outside {MAX_DISTANCE_METERS}m GPS radius). Tap &ldquo;150m Near Only&rdquo; above to refresh GPS.
            </p>
          )}
          {!hasActiveGroup && (
            <button
              type="button"
              onClick={onGoToCreate}
              className="mt-5 h-10 px-6 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-sm font-medium shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all inline-flex items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <span>Create order</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {nearbyOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              user={user}
              groupMembers={groupMembersByOrderId.get(order.id) || []}
              pendingRequests={incomingRequests.filter(
                (r) => r.status === "pending" && r.orderId === order.id
              )}
              myPendingRequest={pendingByOrderId.get(order.id) || null}
              myAcceptedRequest={acceptedByOrderId.get(order.id) || null}
              hasActiveGroup={hasActiveGroup}
              onOpenJoin={handleOpenJoin}
              onWithdraw={onWithdrawRequest}
              onRespondRequest={onRespondRequest}
              onCloseAndFormGroup={onCloseAndFormGroup}
              onExtendTime={onExtendTime}
              onOrderAlone={onOrderAlone}
              onCancelOrder={onCancelOrder}
              onRemoveMember={onRemoveMember}
              onLeaveOrder={onLeaveOrder}
              onOrderExpired={onOrderExpired}
              onOpenGroup={onGoToGroup}
            />
          ))}
        </div>
      )}

      {/* Join Request Modal */}
      {joiningOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[420px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-[#0F172A]">Request to join</h3>
              <button
                type="button"
                onClick={() => setJoiningOrder(null)}
                className="p-1.5 rounded-full text-[#475569] hover:bg-slate-100 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#475569] mb-4">
              Joining <span className="font-semibold text-[#0F172A]">{joiningOrder.creatorName}</span>&apos;s {joiningOrder.platform} order ({joiningOrder.distanceMeters}m away).
            </p>

            <form onSubmit={handleSubmitJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Your cart amount (₹, min ₹{MIN_CONTRIBUTION})
                </label>
                <input
                  type="number"
                  min={MIN_CONTRIBUTION}
                  value={contributionAmount}
                  onChange={(e) => setContributionAmount(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Item note (optional)
                </label>
                <input
                  type="text"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  placeholder="e.g. Milk & bread"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1A73E8]"
                />
              </div>

              {error && (
                <p className="text-xs text-[#DC2626]">{error}</p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setJoiningOrder(null)}
                  className="flex-1 h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm disabled:opacity-60"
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
