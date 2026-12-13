import React from "react";

function GoogleLogo() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function LoginView({ onSignIn, loading, error }) {
  return (
    <div className="min-h-screen flex flex-col text-[#0F172A]">
      <header className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#1A73E8] shadow-sm flex items-center justify-center text-white font-semibold text-sm tracking-tight">
            ONM
          </div>
          <span className="text-[19px] font-semibold tracking-tight text-[#0F172A]">
            OrderNearMe
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[420px] rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-8 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center font-semibold text-base mb-5">
              ONM
            </div>

            <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0F172A]">
              Sign in to OrderNearMe
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
              Use your Google Account to get started. One account keeps your profile verified and unique.
            </p>

            {error && (
              <div className="mt-5 w-full rounded-xl bg-[#FEE2E2] px-4 py-3 text-left text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={onSignIn}
              disabled={loading}
              className="mt-7 w-full h-12 rounded-full border border-slate-200 bg-white hover:bg-[#F8FAFC] text-[#0F172A] font-medium text-sm flex items-center justify-center gap-3 shadow-sm hover:shadow transition-all disabled:opacity-60 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <GoogleLogo />
              <span>{loading ? "Signing in..." : "Continue with Google"}</span>
            </button>

            <p className="mt-6 text-xs text-[#94A3B8] leading-relaxed">
              Location access is requested next to match you with nearby orders.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
