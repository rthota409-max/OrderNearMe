import React from "react";
import { ExternalLink } from "lucide-react";

const DELIVERY_APPS = [
  {
    id: "blinkit",
    name: "Blinkit",
    description: "Browse groceries & check cart total",
    targetTag: "Free delivery ~₹199",
    url: "https://blinkit.com",
    headerBg: "bg-amber-50/90 border-amber-100",
    badgeBg: "#F59E0B",
    badgeText: "#ffffff",
    short: "B",
  },
  {
    id: "instamart",
    name: "Swiggy Instamart",
    description: "Explore daily essentials & snacks",
    targetTag: "Free delivery ~₹199",
    url: "https://www.swiggy.com/instamart",
    headerBg: "bg-orange-50/90 border-orange-100",
    badgeBg: "#EA580C",
    badgeText: "#ffffff",
    short: "I",
  },
  {
    id: "zepto",
    name: "Zepto",
    description: "Check item prices & 10-minute delivery cart",
    targetTag: "Free delivery ~₹199",
    url: "https://www.zeptonow.com",
    headerBg: "bg-purple-50/90 border-purple-100",
    badgeBg: "#7C3AED",
    badgeText: "#ffffff",
    short: "Z",
  },
];

export default function ExploreAppsView() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#0F172A]">
          Explore Delivery Apps
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[#64748B]">
          Open supported quick-commerce apps to browse items and check your cart total.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {DELIVERY_APPS.map((app) => (
          <div
            key={app.id}
            className="rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-md shadow-[0_8px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_32px_rgba(15,23,42,0.1)] transition-all overflow-hidden flex flex-col"
          >
            <div className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 ${app.headerBg}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-sm"
                  style={{
                    backgroundColor: app.badgeBg,
                    color: app.badgeText,
                  }}
                >
                  {app.short}
                </div>
                <p className="text-sm font-semibold text-[#0F172A] truncate">
                  {app.name}
                </p>
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[11px] font-semibold tabular-nums">
                  {app.targetTag}
                </span>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {app.description}
                </p>
              </div>

              <a
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold shadow-sm inline-flex items-center justify-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                <span>Open App</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
