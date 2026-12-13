import React, { useMemo, useState } from "react";
import { MapPin, ArrowRight, X } from "lucide-react";
import {
  MAX_DISTANCE_METERS,
  MIN_CONTRIBUTION,
  PLATFORMS,
  isOrderActive,
} from "../constants/platforms";
import { haversineMeters } from "../services/geo";
import OrderCard from "./OrderCard";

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

  const nowMs = Date.now();

  const nearbyOrders = useMemo(() => {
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
      <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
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
    <div className="space-y-4">
      {/* Platform Filters */}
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

      {/* Orders List */}
      {nearbyOrders.length === 0 ? (
        <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
          <p className="text-base font-medium">No nearby order requests within {MAX_DISTANCE_METERS}m</p>
          <p className="mt-1 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
            Start an order and people nearby can join to hit the target cart faster.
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
