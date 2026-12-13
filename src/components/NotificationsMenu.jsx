import React, { useEffect, useRef, useState } from "react";
import { Bell, Check, CheckCheck, X } from "lucide-react";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";

function formatNotifTime(ms) {
  if (!ms) return "";
  try {
    return new Date(ms).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function NotificationsMenu({ notifications }) {
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const menuRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(notifications);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative w-10 h-10 rounded-full border border-slate-200/80 bg-white/80 hover:bg-white flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
      >
        <Bell className="w-4 h-4 text-[#475569]" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#DC2626]" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[310px] sm:w-[350px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-xl p-4 z-50">
          <div className="flex items-center justify-between px-1 pb-3 gap-2">
            <span className="text-sm font-semibold text-[#0F172A]">
              Notifications{unreadCount > 0 ? ` (${unreadCount})` : ""}
            </span>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={handleMarkAllRead}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium text-[#1967D2] hover:bg-[#E8F0FE] inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-full text-[#475569] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[320px] overflow-y-auto space-y-2">
            {notifications.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-4 text-center text-xs text-[#94A3B8]">
                No notifications yet.
              </div>
            ) : (
              notifications.slice(0, 20).map((item) => (
                <div
                  key={item.id}
                  onClick={() => !item.isRead && markNotificationRead(item.id)}
                  className={`rounded-xl p-3 border cursor-pointer transition-colors ${
                    item.isRead
                      ? "bg-[#F8FAFC] border-slate-200/70 opacity-75"
                      : "bg-[#E8F0FE]/70 border-blue-200/80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#0F172A]">{item.title}</p>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.createdAtMs && (
                        <span className="text-[10px] text-[#94A3B8]">
                          {formatNotifTime(item.createdAtMs)}
                        </span>
                      )}
                      {!item.isRead && (
                        <Check className="w-3.5 h-3.5 text-[#1A73E8]" />
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {item.body}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
