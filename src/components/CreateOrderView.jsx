import React, { useState } from "react";
import { MapPin } from "lucide-react";
import { MIN_CONTRIBUTION, PLATFORMS } from "../constants/platforms";

export default function CreateOrderView({
  profile,
  locationState,
  onRequestLocation,
  hasActiveGroup,
  onCreateOrder,
  onGoToGroup,
}) {
  const [platform, setPlatform] = useState("blinkit");
  const [myAmount, setMyAmount] = useState("");
  const [targetCart, setTargetCart] = useState("199");
  const [deliveryFee, setDeliveryFee] = useState("30");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (hasActiveGroup) {
    return (
      <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
        <h2 className="text-lg font-medium">You already have an active group</h2>
        <p className="mt-1.5 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
          Complete or wait for your current group to expire before creating a new order.
        </p>
        <button
          type="button"
          onClick={onGoToGroup}
          className="mt-5 h-10 px-6 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-sm font-medium"
        >
          Open active group
        </button>
      </div>
    );
  }

  if (locationState.status !== "granted") {
    return (
      <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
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
    setSubmitting(true);
    setError("");
    try {
      await onCreateOrder({
        platform,
        myAmount,
        targetCart,
        deliveryFee,
        note,
      });
    } catch (err) {
      setError(err?.message || "Could not create order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-6 sm:p-8">
        <h2 className="text-xl font-medium tracking-tight">Create an order</h2>
        <p className="mt-1 text-xs text-[#5f6368] dark:text-[#9aa0a6]">
          Visible to users within 150m for 60 minutes · Delivering to: {profile?.address}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Platform selector (Blinkit, Instamart, Zepto only) */}
          <div>
            <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-2">
              Grocery app
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {PLATFORMS.map((p) => {
                const selected = platform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlatform(p.id)}
                    className={`h-11 rounded-xl border text-xs font-medium transition-colors ${
                      selected
                        ? "border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8] dark:border-[#8ab4f8] dark:bg-[#1a73e8]/20 dark:text-[#8ab4f8]"
                        : "border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                My cart (₹, min {MIN_CONTRIBUTION})
              </label>
              <input
                type="number"
                min={MIN_CONTRIBUTION}
                value={myAmount}
                onChange={(e) => setMyAmount(e.target.value)}
                placeholder="99"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                Target cart (₹)
              </label>
              <input
                type="number"
                min={MIN_CONTRIBUTION}
                value={targetCart}
                onChange={(e) => setTargetCart(e.target.value)}
                placeholder="199"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                Delivery fee (₹)
              </label>
              <input
                type="number"
                min="0"
                max="500"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                placeholder="30"
                className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
              Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Ordering in 15 mins from Hostel Gate 2"
              className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8]"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-[#fce8e6] dark:bg-[#5c2b29] px-3.5 py-2.5 text-xs text-[#c5221f] dark:text-[#f28b82]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-sm font-medium disabled:opacity-60"
          >
            {submitting ? "Posting order..." : "Post nearby order"}
          </button>
        </form>
      </div>
    </div>
  );
}
