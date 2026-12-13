import React, { useState } from "react";
import { Bell, Check, X } from "lucide-react";

export default function NotificationPermissionModal({
  onAllow,
  onDismiss,
}) {
  const [requesting, setRequesting] = useState(false);

  const handleAllow = async () => {
    setRequesting(true);
    try {
      await onAllow();
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
      <div className="w-full max-w-[400px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Not now"
            className="p-1.5 rounded-full text-[#475569] hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-[#0F172A]">
            Don&apos;t miss live orders or gate arrivals
          </h3>
          <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#334155]">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Instant join request &amp; acceptance alerts</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Order Placed &amp; Arrived at Gate pings</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Bill split &amp; group chat updates</span>
            </li>
          </ul>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onDismiss}
            disabled={requesting}
            className="flex-1 h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={handleAllow}
            disabled={requesting}
            className="flex-1 h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            {requesting ? "Enabling..." : "Allow Notifications"}
          </button>
        </div>
      </div>
    </div>
  );
}
