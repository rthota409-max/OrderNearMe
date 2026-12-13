import React, { useMemo, useState } from "react";
import { MapPin, X } from "lucide-react";
import {
  MIN_CONTRIBUTION,
  PLATFORMS,
  WAIT_DURATIONS,
} from "../constants/platforms";
import { validateOrderInput } from "../services/orderValidation";

export default function CreateOrderView({
  locationState,
  onRequestLocation,
  hasActiveGroup,
  hasPendingRequests,
  onCreateOrder,
  onGoToGroup,
  onClose,
}) {
  const [orderType, setOrderType] = useState("immediate");
  const [scheduledTime, setScheduledTime] = useState("");
  const [platform, setPlatform] = useState("blinkit");
  const [myAmount, setMyAmount] = useState("");
  const [targetCart, setTargetCart] = useState("199");
  const [maxCap, setMaxCap] = useState("");
  const [waitMinutes, setWaitMinutes] = useState(15);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const hasMyAmount = myAmount !== "";
  const hasTargetCart = targetCart !== "";
  const hasMaxCap = maxCap !== "";

  const isMyAmountLow =
    hasMyAmount &&
    (!Number.isFinite(Number(myAmount)) ||
      Number(myAmount) <= 0 ||
      Number(myAmount) < MIN_CONTRIBUTION);

  const isCartComparisonInvalid =
    hasMyAmount &&
    hasTargetCart &&
    (Number(myAmount) <= 0 ||
      Number(targetCart) <= 0 ||
      Number(myAmount) >= Number(targetCart));

  const isMaxCapInvalid =
    hasMaxCap &&
    hasTargetCart &&
    Number(maxCap) < Number(targetCart);

  const inlineCartError = useMemo(() => {
    if (isMyAmountLow) {
      return `My Cart must be at least ₹${MIN_CONTRIBUTION}.`;
    }
    if (isCartComparisonInvalid) {
      return "My Cart must be less than Target amount.";
    }
    if (isMaxCapInvalid) {
      return "Max Cap must be greater than or equal to Target.";
    }
    return "";
  }, [isMyAmountLow, isCartComparisonInvalid, isMaxCapInvalid]);

  const liveValidation = useMemo(
    () =>
      validateOrderInput({
        orderType,
        scheduledTime,
        platform,
        myAmount,
        targetCart,
        maxCap,
        waitMinutes,
        note,
      }),
    [orderType, scheduledTime, platform, myAmount, targetCart, maxCap, waitMinutes, note]
  );

  if (hasActiveGroup) {
    return (
      <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
        <h2 className="text-lg font-medium">You already have an active order or group</h2>
        <p className="mt-1.5 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
          Complete or close your current order/group before creating a new order.
        </p>
        <button
          type="button"
          onClick={onGoToGroup}
          className="mt-5 h-10 px-6 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-sm font-medium"
        >
          View active order / group
        </button>
      </div>
    );
  }

  if (hasPendingRequests) {
    return (
      <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
        <h2 className="text-lg font-medium">You have pending join requests</h2>
        <p className="mt-1.5 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
          You cannot post a new order while you have pending requests on other orders. Withdraw them in the Request tab first.
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-5 h-10 px-6 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-sm font-medium"
          >
            Go to Request tab
          </button>
        )}
      </div>
    );
  }

  if (locationState.status !== "granted") {
    return (
      <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
        <div className="w-11 h-11 rounded-2xl bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] flex items-center justify-center mx-auto mb-4">
          <MapPin className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-medium">Location access required</h2>
        <p className="mt-1.5 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
          Allow GPS location so people within 150m can discover your order.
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const check = validateOrderInput({
      orderType,
      scheduledTime,
      platform,
      myAmount,
      targetCart,
      maxCap,
      waitMinutes,
      note,
    });
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      await onCreateOrder({
        orderType,
        scheduledTime,
        platform,
        myAmount,
        targetCart,
        maxCap,
        waitMinutes,
        note,
      });
    } catch (err) {
      setError(err?.message || "Could not publish order.");
    } finally {
      setSubmitting(false);
    }
  };

  const myCartBorderClass =
    isMyAmountLow || isCartComparisonInvalid
      ? "border-[#d93025] dark:border-[#f28b82] focus:border-[#d93025] dark:focus:border-[#f28b82]"
      : "border-[#dadce0] dark:border-[#3c4043] focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]";

  const targetBorderClass = isCartComparisonInvalid
    ? "border-[#d93025] dark:border-[#f28b82] focus:border-[#d93025] dark:focus:border-[#f28b82]"
    : "border-[#dadce0] dark:border-[#3c4043] focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]";

  const maxCapBorderClass = isMaxCapInvalid
    ? "border-[#d93025] dark:border-[#f28b82] focus:border-[#d93025] dark:focus:border-[#f28b82]"
    : "border-[#dadce0] dark:border-[#3c4043] focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]";

  return (
    <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-5 sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg sm:text-xl font-medium tracking-tight">
          Post Group Order
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] flex items-center justify-center text-[#5f6368] dark:text-[#e3e3e3]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Order Type: Immediate | Scheduled */}
        <div>
          <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
            Order Type
          </label>
          <div className="grid grid-cols-2 p-1 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314]">
            {[
              { id: "immediate", label: "Immediate" },
              { id: "scheduled", label: "Scheduled" },
            ].map((type) => {
              const selected = orderType === type.id;
              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setOrderType(type.id)}
                  className={`h-9 rounded-full text-xs font-medium transition-colors ${
                    selected
                      ? "bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1a73e8] dark:text-white"
                      : "text-[#5f6368] dark:text-[#9aa0a6] hover:text-[#1f1f1f] dark:hover:text-[#e3e3e3]"
                  }`}
                >
                  {type.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scheduled Time (only when Scheduled is selected) */}
        {orderType === "scheduled" && (
          <div>
            <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
              Scheduled Time *
            </label>
            <input
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm text-[#1f1f1f] dark:text-[#e3e3e3] focus:outline-none focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]"
              required
            />
          </div>
        )}

        {/* Supported Platform: Blinkit | Instamart | Zepto */}
        <div>
          <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
            Supported Platform
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            {PLATFORMS.map((p) => {
              const selected = platform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatform(p.id)}
                  className={`h-9 px-4 rounded-full border text-xs font-medium transition-colors ${
                    selected
                      ? "border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8] dark:border-[#8ab4f8] dark:bg-[#1a73e8]/25 dark:text-[#8ab4f8]"
                      : "border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* My Cart (₹)* | Target (₹)* | Max Cap (₹) */}
        <div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                My Cart (₹)*
              </label>
              <input
                type="number"
                min={MIN_CONTRIBUTION}
                value={myAmount}
                onChange={(e) => setMyAmount(e.target.value)}
                placeholder="100"
                className={`w-full h-11 px-3 rounded-2xl border bg-white dark:bg-[#131314] text-sm text-[#1f1f1f] dark:text-[#e3e3e3] placeholder:text-[#5f6368] dark:placeholder:text-[#9aa0a6] focus:outline-none ${myCartBorderClass}`}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                Target (₹)*
              </label>
              <input
                type="number"
                min={MIN_CONTRIBUTION}
                value={targetCart}
                onChange={(e) => setTargetCart(e.target.value)}
                placeholder="199"
                className={`w-full h-11 px-3 rounded-2xl border bg-white dark:bg-[#131314] text-sm text-[#1f1f1f] dark:text-[#e3e3e3] placeholder:text-[#5f6368] dark:placeholder:text-[#9aa0a6] focus:outline-none ${targetBorderClass}`}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                Max Cap (₹)
              </label>
              <input
                type="number"
                min={MIN_CONTRIBUTION}
                value={maxCap}
                onChange={(e) => setMaxCap(e.target.value)}
                placeholder="Optional"
                className={`w-full h-11 px-3 rounded-2xl border bg-white dark:bg-[#131314] text-sm text-[#1f1f1f] dark:text-[#e3e3e3] placeholder:text-[#5f6368] dark:placeholder:text-[#9aa0a6] focus:outline-none ${maxCapBorderClass}`}
              />
            </div>
          </div>

          {inlineCartError && (
            <p className="mt-1.5 text-xs text-[#d93025] dark:text-[#f28b82]">
              {inlineCartError}
            </p>
          )}
        </div>

        {/* Wait Duration: 5m | 10m | 15m | 30m */}
        <div>
          <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
            Wait Duration
          </label>
          <div className="grid grid-cols-4 gap-2">
            {WAIT_DURATIONS.map((mins) => {
              const selected = waitMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setWaitMinutes(mins)}
                  className={`h-9 rounded-full border text-xs font-medium transition-colors ${
                    selected
                      ? "border-[#1a73e8] bg-[#1a73e8] text-white dark:border-[#8ab4f8] dark:bg-[#8ab4f8] dark:text-[#041e49]"
                      : "border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
                  }`}
                >
                  {mins}m
                </button>
              );
            })}
          </div>
        </div>

        {/* Description / Notes */}
        <div>
          <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
            Description / Notes
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Milk & snacks / Ordering at 11 PM"
            className="w-full h-11 px-3.5 rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm text-[#1f1f1f] dark:text-[#e3e3e3] placeholder:text-[#5f6368] dark:placeholder:text-[#9aa0a6] focus:outline-none focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-[#fce8e6] dark:bg-[#5c2b29] px-3.5 py-2.5 text-xs text-[#c5221f] dark:text-[#f28b82]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !liveValidation.valid}
          className="w-full h-11 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:hover:bg-[#aecbfa] text-white dark:text-[#041e49] text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting
            ? "Publishing..."
            : orderType === "scheduled"
            ? "Publish Scheduled Order Request"
            : "Publish Live Order Request"}
        </button>
      </form>
    </div>
  );
}
