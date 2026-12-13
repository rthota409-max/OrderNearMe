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
    <div className="min-h-screen flex flex-col bg-[#ffffff] dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3]">
      <header className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1a73e8] flex items-center justify-center text-white font-semibold text-sm tracking-tight">
            ONM
          </div>
          <span className="text-[19px] font-medium tracking-tight text-[#1f1f1f] dark:text-[#e3e3e3]">
            OrderNearMe
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[420px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#e8f0fe] dark:bg-[#1a73e8]/20 text-[#1a73e8] dark:text-[#8ab4f8] flex items-center justify-center font-semibold text-base mb-5">
              ONM
            </div>

            <h1 className="text-2xl sm:text-[26px] font-medium tracking-tight text-[#1f1f1f] dark:text-[#e3e3e3]">
              Sign in to OrderNearMe
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5f6368] dark:text-[#9aa0a6]">
              Use your Google Account to get started. One account keeps your profile verified and unique.
            </p>

            {error && (
              <div className="mt-5 w-full rounded-xl bg-[#fce8e6] dark:bg-[#5c2b29] px-4 py-3 text-left text-xs text-[#c5221f] dark:text-[#f28b82]">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={onSignIn}
              disabled={loading}
              className="mt-7 w-full h-12 rounded-full border border-[#dadce0] dark:border-[#5f6368] bg-white dark:bg-[#131314] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] text-[#1f1f1f] dark:text-[#e3e3e3] font-medium text-sm flex items-center justify-center gap-3 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <GoogleLogo />
              <span>{loading ? "Signing in..." : "Continue with Google"}</span>
            </button>

            <p className="mt-6 text-xs text-[#5f6368] dark:text-[#9aa0a6] leading-relaxed">
              Location access is requested next to match you with nearby orders.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
