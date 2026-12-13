import React from "react";
import {
  MapPin,
  Users,
  MessageSquare,
  Receipt,
  Radar,
  ShieldCheck,
  Clock,
  Star,
  Compass,
  SlidersHorizontal,
  ArrowRight,
} from "lucide-react";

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

const STEPS = [
  {
    num: "01",
    icon: MapPin,
    title: "Post or Spot Live Carts",
    desc: "See only active Blinkit, Instamart, or Zepto carts within 150m with live countdown timers—no scrolling through dead chat messages.",
  },
  {
    num: "02",
    icon: Users,
    title: "Accept & Lock the Group",
    desc: "Hosts review nearby join requests with member ratings and gender badges, set an optional Max Cap, and form the group once 2+ people join.",
  },
  {
    num: "03",
    icon: MessageSquare,
    title: "Coordinate in a Temporary Room",
    desc: "Share your items in a focused 30-minute group chat. The host places the combined order on the delivery app and taps quick status updates (Ordering, Order Placed, Arrived at Gate).",
  },
  {
    num: "04",
    icon: Receipt,
    title: "Split the Bill & Rate",
    desc: "The host enters final taxes, fees, and coupon discounts once—OrderNearMe Bot splits each person's share by cart %, shares UPI details, tracks Paid status, and lets members rate the experience.",
  },
];

const FEATURES = [
  {
    icon: Clock,
    title: "Only Active Orders, Zero Noise",
    desc: "Every posted cart has a live countdown timer and progress bar, so you instantly see who is ordering right now and how much more is needed for free delivery.",
  },
  {
    icon: Radar,
    title: "Hyperlocal 150m Matching",
    desc: "Connects you only with people in your hostel, PG, or apartment block—keeping coordination fast and handoffs right at your gate.",
  },
  {
    icon: Receipt,
    title: "Proportional Bot Bill Split",
    desc: "Stop arguing over handling fees, GST, or coupon math. Enter the final fees and discount once, and the bot calculates everyone's exact share by cart percentage with 1-tap UPI copy.",
  },
  {
    icon: SlidersHorizontal,
    title: "Host Controls & Max Cap",
    desc: "Hosts stay in full control—set a Max Cap so you never pay more upfront than you're comfortable with, and accept only the join requests you want.",
  },
  {
    icon: Compass,
    title: "Focused 30-Minute Rooms",
    desc: "Each group gets a clean, temporary chat room with 1-tap host updates and smart quick replies, then closes cleanly so your phone never fills up with dead groups.",
  },
  {
    icon: Star,
    title: "Verified Trust & Fair Ratings",
    desc: "Google-verified profiles, visible star ratings, gender visibility on orders and requests, and required reasons for ratings under 5★ keep every group reliable.",
  },
];

export default function LoginView({ onSignIn, loading, error }) {
  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden bg-gradient-to-br from-[#F1F5FB] via-[#F8FBFF] to-[#E6F0FE] text-[#0F172A]">
      {/* Subtle Ambient Light-Blue Glow Blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-[#1A73E8]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 -right-28 w-[380px] h-[380px] rounded-full bg-sky-400/10 blur-3xl"
      />

      {/* Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/75 backdrop-blur-lg border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#1A73E8] shadow-sm flex items-center justify-center text-white font-semibold text-xs tracking-tight">
              ONM
            </div>
            <span className="text-[19px] font-semibold tracking-tight text-[#0F172A]">
              OrderNearMe
            </span>
          </div>

          <div className="flex items-center gap-6">
            <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#475569]">
              <button
                type="button"
                onClick={() => scrollToSection("how-it-works")}
                className="hover:text-[#1A73E8] transition-colors"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="hover:text-[#1A73E8] transition-colors"
              >
                Features
              </button>
            </nav>

            <button
              type="button"
              onClick={() => scrollToSection("signin-card")}
              className="h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs sm:text-sm font-medium shadow-sm transition-all"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* Hero Section (2-Column Split on Desktop) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Value Proposition */}
            <div className="lg:col-span-7 space-y-6 animate-m3-fade-in">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8F0FE] border border-blue-200/70 text-[#1967D2] text-xs font-semibold">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16A34A] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16A34A]" />
                </span>
                <span>Built for Hostels, PGs &amp; Apartments · Within 150m</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A] leading-[1.12]">
                Find People Ordering Nearby. Save Together.
              </h1>

              <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl">
                Skip the messy WhatsApp groups where you never know which carts are still active. Discover people within 150 meters ordering from Blinkit, Instamart, or Zepto right now—combine carts to unlock free delivery, lower per-person fees, and split every rupee fairly.
              </p>

              {/* Supported Platform Pills */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xs font-semibold text-[#475569]">
                  Coordinate carts for:
                </span>
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-amber-200/80 shadow-sm text-xs font-semibold text-[#0F172A]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                  Blinkit
                </span>
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-orange-200/80 shadow-sm text-xs font-semibold text-[#0F172A]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" />
                  Swiggy Instamart
                </span>
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-purple-200/80 shadow-sm text-xs font-semibold text-[#0F172A]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]" />
                  Zepto
                </span>
              </div>

              {/* Trust Metrics */}
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm font-medium text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <Radar className="w-4 h-4 text-[#1A73E8]" />
                  Live 150m Carts Only
                </span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-[#1A73E8]" />
                  Fair Bot Bill Split
                </span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#1A73E8]" />
                  No WhatsApp Clutter
                </span>
              </div>
            </div>

            {/* Right Column: Upgraded Google Sign-In Card */}
            <div className="lg:col-span-5" id="signin-card">
              <div className="rounded-3xl border border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-[0_12px_36px_rgba(15,23,42,0.06)] p-7 sm:p-9 animate-m3-fade-in">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center font-semibold text-base mb-5">
                    ONM
                  </div>

                  <h2 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
                    Sign in to OrderNearMe
                  </h2>
                  <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                    Sign in with Google to keep every member verified and accountable.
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
                    className="mt-7 w-full h-12 rounded-full border border-slate-200 bg-white hover:bg-[#F8FAFC] text-[#0F172A] font-medium text-sm flex items-center justify-center gap-3 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                  >
                    {loading ? (
                      <span className="w-4 h-4 rounded-full border-2 border-[#1A73E8] border-t-transparent animate-spin" />
                    ) : (
                      <GoogleLogo />
                    )}
                    <span>{loading ? "Signing in..." : "Continue with Google"}</span>
                  </button>

                  <p className="mt-5 inline-flex items-start gap-1.5 text-xs text-[#64748B] leading-relaxed text-left">
                    <ShieldCheck className="w-4 h-4 text-[#1A73E8] shrink-0 mt-0.5" />
                    <span>
                      Location is used solely to match you with active orders within 150m.
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How OrderNearMe Works (4-Step Flow) */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              How It Works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#475569]">
              A clean, dedicated way to pool quick-commerce carts with people right around you.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-3xl border border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-[0_12px_36px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all p-6 flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#E8F0FE] text-[#1967D2] text-xs font-bold tabular-nums">
                      {step.num}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-[#1A73E8] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Key Features (6-Card Bento Grid) */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Why OrderNearMe Beats WhatsApp Groups
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#475569]">
              Purpose-built for hostels, PGs, and apartments where people order from the same apps every day.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-3xl border border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-[0_12px_36px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-2xl bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[#0F172A]">
                    {feat.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-16">
          <div className="rounded-3xl border border-blue-200/80 bg-gradient-to-r from-[#E8F0FE] via-[#F0F6FF] to-[#E8F0FE] p-8 sm:p-10 shadow-[0_12px_36px_rgba(26,115,232,0.08)] flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                Need a few more rupees for free delivery?
              </h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                Check who&apos;s ordering within 150m right now—or start a live cart in seconds.
              </p>
            </div>

            <button
              type="button"
              onClick={onSignIn}
              disabled={loading}
              className="h-12 px-6 rounded-full bg-white hover:bg-[#F8FAFC] border border-slate-200 text-[#0F172A] text-sm font-medium shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all inline-flex items-center gap-3 shrink-0 disabled:opacity-60"
            >
              {loading ? (
                <span className="w-4 h-4 rounded-full border-2 border-[#1A73E8] border-t-transparent animate-spin" />
              ) : (
                <GoogleLogo />
              )}
              <span>{loading ? "Signing in..." : "Continue with Google"}</span>
              <ArrowRight className="w-4 h-4 text-[#1A73E8]" />
            </button>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 border-t border-slate-200/70 bg-white/60 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#1A73E8] text-white font-semibold text-[10px] flex items-center justify-center">
              ONM
            </span>
            <span className="font-semibold text-[#0F172A]">OrderNearMe</span>
          </div>
          <p>OrderNearMe — Real-time group ordering coordination for hostels, PGs, and apartments.</p>
        </div>
      </footer>
    </div>
  );
}
