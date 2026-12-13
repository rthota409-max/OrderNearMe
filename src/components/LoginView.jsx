import React, { useState } from "react";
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
  ArrowDown,
  ChevronDown,
  X,
  Shield,
  Eye,
  EyeOff,
} from "lucide-react";
import { verifyAdminCredentials } from "../services/adminService";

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
    title: "Post or Browse",
    desc: "Post your cart and target amount, or browse active Blinkit, Swiggy Instamart, and Zepto carts within 150m.",
  },
  {
    num: "02",
    icon: Users,
    title: "Accept & Lock",
    desc: "Hosts review join requests with ratings and profile badges, set an optional Max cap, and lock the group once 2+ people join.",
  },
  {
    num: "03",
    icon: MessageSquare,
    title: "Coordinate in Room",
    desc: "Chat in a temporary 30-minute room. The host places the order and taps quick updates: Ordering, Order Placed, Arrived at Gate.",
  },
  {
    num: "04",
    icon: Receipt,
    title: "Split & Rate",
    desc: "Optionally enter taxes, fees, and coupons to calculate each person's share by cart %, settle directly however you prefer, and rate the group afterward.",
  },
];

const FEATURES = [
  {
    icon: Clock,
    title: "Active Carts with Live Timers",
    desc: "Every posted cart shows a live countdown and progress bar, so you only see orders happening right now.",
  },
  {
    icon: Radar,
    title: "150m Hyperlocal Matching",
    desc: "Connects you only with people within 150 meters of your GPS location, keeping handoffs quick right at your gate.",
  },
  {
    icon: Receipt,
    title: "Optional Bill Calculator",
    desc: "Want quick math? Optionally enter total taxes, fees, and coupons to see each person's share by cart %, copy a host's UPI ID if shared, or use a manual paid checklist—or split on your own.",
  },
  {
    icon: SlidersHorizontal,
    title: "Host Controls & Order Limits",
    desc: "Hosts stay in control with an optional Max cap on total cart value and full approval over every join request.",
  },
  {
    icon: Compass,
    title: "Temporary 30-Minute Rooms",
    desc: "Coordinate inside a focused group chat with 1-tap order status updates and quick replies, then close cleanly once delivered.",
  },
  {
    icon: Star,
    title: "Google Sign-In & Ratings",
    desc: "Google sign-in, visible star ratings, optional gender badges on orders and requests, and required reasons for ratings below 5★ help everyone decide who they feel comfortable ordering with.",
  },
];

const FAQS = [
  {
    q: "Is my exact GPS location shown to others?",
    a: "No. Your location is used only to calculate distance and show orders within 150 meters. Your exact coordinates are never publicly displayed.",
  },
  {
    q: "Does OrderNearMe place or track my delivery?",
    a: "No. OrderNearMe is a coordination and bill-splitting tool. The host places the combined order directly on Blinkit, Swiggy Instamart, or Zepto and shares quick stage updates in the group room.",
  },
  {
    q: "Who can see my profile?",
    a: "Only signed-in users nearby can see your display name, star rating, optional gender badge, and the hostel or building label you entered when coordinating an order.",
  },
  {
    q: "How do payments and accountability work?",
    a: "OrderNearMe does not process, hold, or verify payments. After forming a group, members settle directly with each other however they choose—in person, cash, or UPI. The in-app bill split calculator and paid checklist are completely optional helpers. Hosts can also set an optional Max cap, and members can rate each other after closing the group (with reasons required for ratings below 5★).",
  },
];

export default function LoginView({ onSignIn, loading, error, onAdminLogin }) {
  const [openFaq, setOpenFaq] = useState(0);
  const [legalModal, setLegalModal] = useState(null); // null | "privacy" | "terms"
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [adminError, setAdminError] = useState("");

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    setAdminError("");
    if (verifyAdminCredentials(adminUser, adminPass)) {
      setShowAdminModal(false);
      onAdminLogin?.();
    } else {
      setAdminError("Invalid admin username or password.");
    }
  };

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
            <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#334155]">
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
        <section className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[75vh] py-12 flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Value Proposition */}
            <div className="lg:col-span-7 space-y-6 animate-m3-fade-in">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8F0FE] border border-blue-200/70 text-[#1967D2] text-xs font-semibold">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16A34A] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16A34A]" />
                </span>
                <span>Hostels · PGs · Apartments · Within 150m</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A] leading-[1.12]">
                Small cart? Order with people nearby.
              </h1>

              <p className="text-base sm:text-lg text-[#334155] leading-relaxed max-w-xl">
                See who&apos;s ordering from Blinkit, Swiggy Instamart, or Zepto within 150 meters right now. Pool your carts to hit free delivery and save on extra fees.
              </p>

              {/* Supported Platform Pills */}
              <div className="flex items-center gap-2.5 flex-wrap">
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

              {/* Feature Highlights Row */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm font-medium text-[#334155]">
                <span className="inline-flex items-center gap-1.5">
                  <Radar className="w-4 h-4 text-[#1A73E8]" />
                  150m nearby only
                </span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#1A73E8]" />
                  Live timers
                </span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-[#1A73E8]" />
                  Easy bill split
                </span>
              </div>

              {/* Clean Secondary Link */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection("how-it-works")}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1A73E8] hover:text-[#1557B0] transition-colors"
                >
                  <span>See how it works</span>
                  <ArrowDown className="w-4 h-4" />
                </button>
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
                  <p className="mt-2 text-sm text-[#334155] leading-relaxed">
                    Sign in with Google to post a cart or join a nearby order.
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

                  <p className="mt-5 inline-flex items-start gap-1.5 text-xs text-[#475569] leading-relaxed text-left">
                    <ShieldCheck className="w-4 h-4 text-[#1A73E8] shrink-0 mt-0.5" />
                    <span>
                      Location is only used to match you with orders within 150m.
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works (4 Equal-Height Aligned Cards) */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              How It Works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#334155]">
              Four simple steps to pool nearby orders and split costs cleanly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="h-full flex flex-col rounded-3xl border border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-[0_12px_36px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all p-6 gap-4"
                >
                  <div className="flex items-center justify-between shrink-0">
                    <span className="px-2.5 py-1 rounded-full bg-[#E8F0FE] text-[#1967D2] text-xs font-bold tabular-nums">
                      {step.num}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-[#1A73E8] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col">
                    <h3 className="text-base font-semibold text-[#0F172A] whitespace-nowrap truncate">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[15px] text-[#334155] leading-relaxed">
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
              Built for Quick, Fair Group Ordering
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#334155]">
              Everything you need to pool everyday orders with people right around you.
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
                  <p className="text-[15px] text-[#334155] leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Safety & FAQ Accordion */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Safety &amp; Common Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-sm overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm sm:text-base font-semibold text-[#0F172A]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#475569] shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-[15px] text-[#334155] leading-relaxed border-t border-slate-200/60 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-16">
          <div className="rounded-3xl border border-blue-200/80 bg-gradient-to-r from-[#E8F0FE] via-[#F0F6FF] to-[#E8F0FE] p-8 sm:p-10 shadow-[0_12px_36px_rgba(26,115,232,0.08)] flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                Short of the minimum cart value?
              </h2>
              <p className="mt-1.5 text-[15px] text-[#334155]">
                Check who&apos;s ordering within 150m right now—or post a live cart in seconds.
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

      {/* Launch-Ready Footer */}
      <footer className="relative z-10 border-t border-slate-200/70 bg-white/70 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 space-y-3 text-xs text-[#475569]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#1A73E8] text-white font-semibold text-[10px] flex items-center justify-center">
                ONM
              </span>
              <span className="font-semibold text-[#0F172A]">
                OrderNearMe — Hyperlocal group ordering coordination.
              </span>
            </div>

            <div className="flex items-center gap-4 font-medium">
              <button
                type="button"
                onClick={() => setLegalModal("privacy")}
                className="hover:text-[#1A73E8] transition-colors"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalModal("terms")}
                className="hover:text-[#1A73E8] transition-colors"
              >
                Terms of Service
              </button>
              <a
                href="mailto:rthota409@gmail.com"
                className="hover:text-[#1A73E8] transition-colors"
              >
                Contact
              </a>
            </div>
          </div>

          <p className="text-center sm:text-left text-[#475569]">
            OrderNearMe is an independent tool and is not affiliated with, endorsed by, or partnered with Blinkit, Swiggy Instamart, or Zepto.
          </p>
        </div>
      </footer>

      {/* Subtle Bottom-Left Admin Trigger */}
      <button
        type="button"
        onClick={() => {
          setAdminError("");
          setAdminUser("");
          setAdminPass("");
          setShowAdminModal(true);
        }}
        className="fixed bottom-4 left-4 z-40 h-8 px-3 rounded-full border border-slate-200/80 bg-white/80 backdrop-blur-md text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] hover:bg-white shadow-sm inline-flex items-center gap-1.5 transition-colors"
      >
        <Shield className="w-3.5 h-3.5" />
        <span>Admin</span>
      </button>

      {/* Admin Login Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[400px] rounded-3xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-[#0F172A]">Admin Sign In</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="p-1.5 rounded-full text-[#475569] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdminSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showAdminPass ? "text" : "password"}
                    required
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass((p) => !p)}
                    aria-label={showAdminPass ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A]"
                  >
                    {showAdminPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {adminError && (
                <p className="text-xs font-medium text-[#DC2626] bg-[#FEE2E2] rounded-xl px-3 py-2">
                  {adminError}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Sign In as Admin
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Privacy Policy / Terms of Service Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[460px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#0F172A]">
                {legalModal === "privacy" ? "Privacy Policy" : "Terms of Service"}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-full text-[#475569] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {legalModal === "privacy" ? (
              <div className="space-y-2.5 text-sm text-[#334155] leading-relaxed">
                <p>
                  OrderNearMe uses Google Authentication so each user signs in with a profile tied to their Google account.
                </p>
                <p>
                  Your GPS location is used solely to calculate distance and display active orders within 150 meters. Exact coordinates are never publicly shown to other users.
                </p>
                <p>
                  Only signed-in users nearby can see your display name, star rating, optional gender badge, and typed address when coordinating an order.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 text-sm text-[#334155] leading-relaxed">
                <p>
                  OrderNearMe is a peer-to-peer coordination tool for nearby users. It does not place, process, or track deliveries, and it does not process, hold, or guarantee any payments.
                </p>
                <p>
                  Hosts place combined orders directly on third-party delivery apps (Blinkit, Swiggy Instamart, or Zepto). Members are solely responsible for how they settle amounts with each other (in person, cash, UPI, or otherwise); the in-app bill split calculator is provided purely as an optional convenience.
                </p>
                <p>
                  OrderNearMe is not affiliated with, endorsed by, or partnered with Blinkit, Swiggy Instamart, or Zepto.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="w-full h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
