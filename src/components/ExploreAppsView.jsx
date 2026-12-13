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
        <h2 className="text-xl font-medium tracking-tight">
          Explore Delivery Apps
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[#5f6368] dark:text-[#9aa0a6]">
          Open supported quick-commerce apps to browse items and check your cart total.
        </p>
      </div>

      <div className="space-y-3">
        {DELIVERY_APPS.map((app) => (
          <div
            key={app.id}
            className="rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-4 sm:p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center font-semibold text-base shrink-0"
                style={{
                  backgroundColor: app.badgeBg,
                  color: app.badgeText,
                }}
              >
                {app.short}
              </div>

              <div className="min-w-0">
                <p className="text-base font-medium truncate">{app.name}</p>
                <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] truncate mt-0.5">
                  {app.description}
                </p>
              </div>
            </div>

            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-4 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:hover:bg-[#aecbfa] text-white dark:text-[#041e49] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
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
