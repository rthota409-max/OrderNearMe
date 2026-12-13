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
        className="relative w-10 h-10 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] flex items-center justify-center"
      >
        <Bell className="w-4 h-4 text-[#5f6368] dark:text-[#e3e3e3]" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#d93025]" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[310px] sm:w-[350px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#282a2c] shadow-lg p-4 z-50">
          <div className="flex items-center justify-between px-1 pb-3 gap-2">
            <span className="text-sm font-medium">
              Notifications{unreadCount > 0 ? ` (${unreadCount})` : ""}
            </span>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={handleMarkAllRead}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium text-[#1a73e8] dark:text-[#8ab4f8] hover:bg-[#e8f0fe] dark:hover:bg-[#1a73e8]/20 inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-full text-[#5f6368] hover:bg-[#e8eaed] dark:hover:bg-[#3c4043]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[320px] overflow-y-auto space-y-2">
            {notifications.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#1e1f20] p-4 text-center text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                No notifications yet.
              </div>
            ) : (
              notifications.slice(0, 20).map((item) => (
                <div
                  key={item.id}
                  onClick={() => !item.isRead && markNotificationRead(item.id)}
                  className={`rounded-2xl p-3 border cursor-pointer ${
                    item.isRead
                      ? "bg-white dark:bg-[#1e1f20] border-[#e8eaed] dark:border-[#3c4043] opacity-75"
                      : "bg-[#e8f0fe]/60 dark:bg-[#1a73e8]/15 border-[#d2e3fc] dark:border-[#1a73e8]/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium">{item.title}</p>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.createdAtMs && (
                        <span className="text-[10px] text-[#5f6368] dark:text-[#9aa0a6]">
                          {formatNotifTime(item.createdAtMs)}
                        </span>
                      )}
                      {!item.isRead && (
                        <Check className="w-3.5 h-3.5 text-[#1a73e8] dark:text-[#8ab4f8]" />
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] mt-0.5">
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
