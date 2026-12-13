import React from "react";
import { ShieldAlert, Mail, LogOut } from "lucide-react";

export default function BlockedAccountView({ blockedReason = "", onSignOut }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 text-[#0F172A]">
      <div className="w-full max-w-[440px] rounded-3xl border border-red-200/80 bg-white/90 backdrop-blur-xl shadow-[0_12px_36px_rgba(15,23,42,0.08)] p-7 sm:p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-[#0F172A]">
            Account Suspended
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            Your OrderNearMe account has been suspended by an administrator and cannot post orders, join groups, or send messages.
          </p>
        </div>

        {blockedReason && (
          <div className="rounded-2xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#DC2626]">
              Reason
            </p>
            <p className="text-sm text-[#0F172A] mt-0.5">{blockedReason}</p>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] px-4 py-3 text-xs text-[#475569] flex items-center justify-center gap-2">
          <Mail className="w-4 h-4 text-[#1A73E8] shrink-0" />
          <span>
            Need help? Contact{" "}
            <a
              href="mailto:rthota409@gmail.com"
              className="font-semibold text-[#1A73E8] hover:underline"
            >
              rthota409@gmail.com
            </a>
          </span>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full h-11 rounded-full bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
