import React from "react";
import { ExternalLink } from "lucide-react";

const DELIVERY_APPS = [
  {
    id: "blinkit",
    name: "Blinkit",
    description: "Browse groceries & check cart total",
    url: "https://blinkit.com",
    badgeBg: "#f8cb46",
    badgeText: "#1f1f1f",
    short: "B",
  },
  {
    id: "instamart",
    name: "Swiggy Instamart",
    description: "Explore daily essentials & snacks",
    url: "https://www.swiggy.com/instamart",
    badgeBg: "#fc8019",
    badgeText: "#ffffff",
    short: "I",
  },
  {
    id: "zepto",
    name: "Zepto",
    description: "Check item prices & 10-minute delivery cart",
    url: "https://www.zeptonow.com",
    badgeBg: "#7b2cbf",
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
        <p className="mt-1 text-xs sm:text-sm text-[#475569]">
          Open supported quick-commerce apps to browse items and check your cart total.
        </p>
      </div>

      <div className="space-y-3">
        {DELIVERY_APPS.map((app) => (
          <div
            key={app.id}
            className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm hover:shadow-md transition-all p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center font-semibold text-base shrink-0 shadow-sm"
                style={{
                  backgroundColor: app.badgeBg,
                  color: app.badgeText,
                }}
              >
                {app.short}
              </div>

              <div className="min-w-0">
                <p className="text-base font-semibold text-[#0F172A] truncate">{app.name}</p>
                <p className="text-xs text-[#475569] truncate mt-0.5">
                  {app.description}
                </p>
              </div>
            </div>

            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm inline-flex items-center gap-1.5 shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <span>Open App</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
