import React, { useEffect, useState } from "react";
import { MessageSquare, Star, X } from "lucide-react";
import { PLATFORMS, isPastGroupHistory } from "../constants/platforms";
import { subscribeGroupMessages } from "../services/groupService";
import { isGroupRatedByUser } from "../services/ratingService";

export default function HistoryView({ user, groups = [], onRateGroup }) {
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [messages, setMessages] = useState([]);

  const nowMs = Date.now();
  const pastGroups = groups.filter((g) => isPastGroupHistory(g, nowMs));

  useEffect(() => {
    if (!selectedGroup?.id) {
      setMessages([]);
      return;
    }
    const unsub = subscribeGroupMessages(selectedGroup.id, setMessages);
    return () => unsub();
  }, [selectedGroup?.id]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#0F172A]">Previous groups</h2>
        <p className="text-xs text-[#475569] mt-0.5">
          Completed and expired groups (read-only chat history)
        </p>
      </div>

      {pastGroups.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-8 text-center">
          <p className="text-sm text-[#94A3B8]">
            No past groups yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pastGroups.map((group) => {
            const platformMeta = PLATFORMS.find((p) => p.id === group.platform);
            const dateStr = group.createdAtMs
              ? new Date(group.createdAtMs).toLocaleString()
              : "";
            const isCompleted =
              group.status === "completed" || group.status === "closed";
            const needsRating =
              isCompleted && !isGroupRatedByUser(group, user?.uid);

            return (
              <div
                key={group.id}
                className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: platformMeta?.accent || "#1A73E8",
                        color: platformMeta?.text || "#ffffff",
                      }}
                    >
                      {platformMeta?.name || group.platform}
                    </span>
                    <span className="text-xs text-[#475569]">
                      {isCompleted ? "Completed" : "Expired"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#0F172A]">
                    Cart: ₹{group.currentCart || 0} · {(group.members || []).length || 1} members
                  </p>
                  <p className="text-xs text-[#94A3B8]">{dateStr}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {needsRating && onRateGroup && (
                    <button
                      type="button"
                      onClick={() => onRateGroup(group)}
                      className="h-9 px-4 rounded-full bg-[#E8F0FE] text-[#1967D2] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#d2e3fc]"
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>Rate Group Members</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedGroup(group)}
                    className="h-9 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] inline-flex items-center gap-1.5 shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>View chat</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[460px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl flex flex-col max-h-[80vh] shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold capitalize text-[#0F172A]">
                  {selectedGroup.platform} group chat
                </h3>
                <p className="text-xs text-[#94A3B8]">Read-only</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGroup(null)}
                className="p-1.5 rounded-full text-[#475569] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {messages.length === 0 ? (
                <p className="text-xs text-[#94A3B8] text-center py-8">
                  No messages were sent in this group.
                </p>
              ) : (
                messages.map((msg) => {
                  if (msg.senderId === "system") {
                    return (
                      <div
                        key={msg.id}
                        className="rounded-2xl border border-blue-100 bg-[#E8F0FE]/60 p-3 text-xs space-y-1"
                      >
                        <p className="font-semibold text-[#1967D2]">
                          {msg.billData?.isUpdated
                            ? "Updated Bill Split"
                            : msg.senderName || "OrderNearMe Bot"}
                        </p>
                        <p className="whitespace-pre-line text-[#0F172A]">
                          {msg.text}
                        </p>
                      </div>
                    );
                  }
                  const mine = msg.senderId === user.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                    >
                      <span className="text-[10px] text-[#94A3B8] mb-0.5 px-1">
                        {mine ? "You" : msg.senderName}
                      </span>
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                          mine
                            ? "bg-[#1A73E8] text-white"
                            : "bg-[#F8FAFC] border border-slate-200/80 text-[#0F172A]"
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
