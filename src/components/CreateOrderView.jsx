import React, { useMemo, useState } from "react";
import { MapPin, X } from "lucide-react";
import {
  MIN_CONTRIBUTION,
  PLATFORMS,
  SCHEDULED_MAX_ADVANCE_MS,
  SCHEDULED_MIN_ADVANCE_MS,
  WAIT_DURATIONS,
} from "../constants/platforms";
import { validateOrderInput } from "../services/orderValidation";

function toLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toLocalTimeStr(d) {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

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
  const defaultSched = useMemo(() => new Date(Date.now() + 2 * 60 * 60 * 1000), []);
  const [scheduledDate, setScheduledDate] = useState(() => toLocalDateStr(defaultSched));
  const [scheduledTime, setScheduledTime] = useState(() => toLocalTimeStr(defaultSched));
  const [platform, setPlatform] = useState("blinkit");
  const [myAmount, setMyAmount] = useState("");
  const [targetCart, setTargetCart] = useState("199");
  const [targetEditedManually, setTargetEditedManually] = useState(false);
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

  const scheduledAt = useMemo(() => {
    if (orderType !== "scheduled" || !scheduledDate || !scheduledTime) return null;
    const ms = new Date(`${scheduledDate}T${scheduledTime}`).getTime();
    return Number.isFinite(ms) ? ms : null;
  }, [orderType, scheduledDate, scheduledTime]);

  const inlineScheduledError = useMemo(() => {
    if (orderType !== "scheduled") return "";
    if (!scheduledAt) return "Please select a valid date and time.";
    const diff = scheduledAt - Date.now();
    if (diff < SCHEDULED_MIN_ADVANCE_MS) {
      return "Scheduled time must be at least 15 minutes from now.";
    }
    if (diff > SCHEDULED_MAX_ADVANCE_MS) {
      return "Scheduled time must be within the next 7 days.";
    }
    return "";
  }, [orderType, scheduledAt]);

  const liveValidation = useMemo(
    () =>
      validateOrderInput({
        orderType,
        scheduledTime,
        scheduledAt,
        platform,
        myAmount,
        targetCart,
        maxCap,
        waitMinutes,
        note,
      }),
    [orderType, scheduledTime, scheduledAt, platform, myAmount, targetCart, maxCap, waitMinutes, note]
  );

  if (hasActiveGroup) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-8 text-center">
        <h2 className="text-lg font-semibold text-[#0F172A]">You already have an active order or group</h2>
        <p className="mt-1.5 text-sm text-[#475569]">
          Complete or close your current order/group before creating a new order.
        </p>
        <button
          type="button"
          onClick={onGoToGroup}
          className="mt-5 h-10 px-6 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-sm font-medium shadow-sm"
        >
          View active order / group
        </button>
      </div>
    );
  }

  if (hasPendingRequests) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-8 text-center">
        <h2 className="text-lg font-semibold text-[#0F172A]">You have pending join requests</h2>
        <p className="mt-1.5 text-sm text-[#475569]">
          You cannot post a new order while you have pending requests on other orders. Withdraw them in the Request tab first.
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-5 h-10 px-6 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-sm font-medium shadow-sm"
          >
            Go to Request tab
          </button>
        )}
      </div>
    );
  }

  if (locationState.status !== "granted") {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center mx-auto mb-4">
          <MapPin className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-semibold text-[#0F172A]">Location access required</h2>
        <p className="mt-1.5 text-sm text-[#475569]">
          Allow GPS location so people within 150m can discover your order.
        </p>
        <button
          type="button"
          onClick={onRequestLocation}
          className="mt-5 h-10 px-6 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-sm font-medium shadow-sm"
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
      scheduledAt,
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
        scheduledAt,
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
      ? "border-[#DC2626] focus:border-[#DC2626]"
      : "border-slate-200 focus:border-[#1A73E8]";

  const targetBorderClass = isCartComparisonInvalid
    ? "border-[#DC2626] focus:border-[#DC2626]"
    : "border-slate-200 focus:border-[#1A73E8]";

  const maxCapBorderClass = isMaxCapInvalid
    ? "border-[#DC2626] focus:border-[#DC2626]"
    : "border-slate-200 focus:border-[#1A73E8]";

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-5 sm:p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#0F172A]">
          Post Group Order
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-[#475569]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1.5">
            Order Type
          </label>
          <div className="grid grid-cols-2 p-1 rounded-full border border-slate-200 bg-[#F8FAFC]">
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
                      ? "bg-[#E8F0FE] text-[#1967D2] shadow-sm"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {type.label}
                </button>
              );
            })}
          </div>
        </div>

        {orderType === "scheduled" && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Date *
                </label>
                <input
                  type="date"
                  min={toLocalDateStr(new Date())}
                  max={toLocalDateStr(new Date(Date.now() + SCHEDULED_MAX_ADVANCE_MS))}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className={`w-full h-11 px-3 rounded-xl border bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none ${
                    inlineScheduledError
                      ? "border-[#DC2626] focus:border-[#DC2626]"
                      : "border-slate-200 focus:border-[#1A73E8]"
                  }`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Time *
                </label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className={`w-full h-11 px-3 rounded-xl border bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none ${
                    inlineScheduledError
                      ? "border-[#DC2626] focus:border-[#DC2626]"
                      : "border-slate-200 focus:border-[#1A73E8]"
                  }`}
                  required
                />
              </div>
            </div>
            {inlineScheduledError && (
              <p className="text-xs text-[#DC2626]">{inlineScheduledError}</p>
            )}
            <p className="text-[11px] text-[#64748B]">
              Requests and countdown timer open automatically 1 hour before scheduled time.
            </p>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1.5">
            Supported Platform
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            {PLATFORMS.map((p) => {
              const selected = platform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPlatform(p.id);
                    if (!targetEditedManually) {
                      setTargetCart("199");
                    }
                  }}
                  className={`h-9 px-4 rounded-full border text-xs font-medium transition-colors ${
                    selected
                      ? "border-[#1A73E8]/30 bg-[#E8F0FE] text-[#1967D2] shadow-sm"
                      : "border-slate-200 bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                My Cart (₹)*
              </label>
              <input
                type="number"
                min={MIN_CONTRIBUTION}
                value={myAmount}
                onChange={(e) => setMyAmount(e.target.value)}
                placeholder="100"
                className={`w-full h-11 px-3 rounded-xl border bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${myCartBorderClass}`}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Target (₹)*
              </label>
              <input
                type="number"
                min={MIN_CONTRIBUTION}
                value={targetCart}
                onChange={(e) => {
                  setTargetEditedManually(true);
                  setTargetCart(e.target.value);
                }}
                placeholder="199"
                className={`w-full h-11 px-3 rounded-xl border bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${targetBorderClass}`}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Max Cap (₹)
              </label>
              <input
                type="number"
                min={MIN_CONTRIBUTION}
                value={maxCap}
                onChange={(e) => setMaxCap(e.target.value)}
                placeholder="Optional"
                className={`w-full h-11 px-3 rounded-xl border bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${maxCapBorderClass}`}
              />
            </div>
          </div>

          {inlineCartError && (
            <p className="mt-1.5 text-xs text-[#DC2626]">
              {inlineCartError}
            </p>
          )}
        </div>

        {orderType === "immediate" && (
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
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
                        ? "border-[#1A73E8] bg-[#1A73E8] text-white shadow-sm"
                        : "border-slate-200 bg-white text-[#475569] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1.5">
            Description / Notes
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Milk & snacks / Ordering at 11 PM"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1A73E8]"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs text-[#DC2626]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !liveValidation.valid}
          className="w-full h-11 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-sm font-semibold shadow-sm transition-colors disabled:bg-[#CBD5E1] disabled:text-slate-600 disabled:shadow-none disabled:cursor-not-allowed"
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
