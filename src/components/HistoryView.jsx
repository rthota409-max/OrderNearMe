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
        <h2 className="text-xl font-medium tracking-tight">Previous groups</h2>
        <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] mt-0.5">
          Completed and expired groups (read-only chat history)
        </p>
      </div>

      {pastGroups.length === 0 ? (
        <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
          <p className="text-sm text-[#5f6368] dark:text-[#9aa0a6]">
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
                className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: platformMeta?.accent || "#1a73e8",
                        color: platformMeta?.text || "#ffffff",
                      }}
                    >
                      {platformMeta?.name || group.platform}
                    </span>
                    <span className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                      {isCompleted ? "Completed" : "Expired"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium">
                    Cart: ₹{group.currentCart || 0} · {(group.members || []).length || 1} members
                  </p>
                  <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">{dateStr}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {needsRating && onRateGroup && (
                    <button
                      type="button"
                      onClick={() => onRateGroup(group)}
                      className="h-9 px-4 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/25 text-[#1a73e8] dark:text-[#8ab4f8] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#d2e3fc]"
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>Rate Group Members</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedGroup(group)}
                    className="h-9 px-4 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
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

      {/* Read-only Chat Modal */}
      {selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[460px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] flex flex-col max-h-[80vh] shadow-xl">
            <div className="px-5 py-4 border-b border-[#e8eaed] dark:border-[#282a2c] flex items-center justify-between">
              <div>
                <h3 className="text-base font-medium capitalize">
                  {selectedGroup.platform} group chat
                </h3>
                <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">Read-only</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGroup(null)}
                className="p-1.5 rounded-full text-[#5f6368] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {messages.length === 0 ? (
                <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] text-center py-8">
                  No messages were sent in this group.
                </p>
              ) : (
                messages.map((msg) => {
                  if (msg.senderId === "system") {
                    return (
                      <div
                        key={msg.id}
                        className="rounded-2xl border border-[#d2e3fc] dark:border-[#1a73e8]/40 bg-[#e8f0fe]/60 dark:bg-[#131314] p-3 text-xs space-y-1"
                      >
                        <p className="font-semibold text-[#1a73e8] dark:text-[#8ab4f8]">
                          {msg.billData?.isUpdated
                            ? "Updated Bill Split"
                            : msg.senderName || "OrderNearMe Bot"}
                        </p>
                        <p className="whitespace-pre-line text-[#1f1f1f] dark:text-[#e3e3e3]">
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
                      <span className="text-[10px] text-[#5f6368] dark:text-[#9aa0a6] mb-0.5 px-1">
                        {mine ? "You" : msg.senderName}
                      </span>
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                          mine
                            ? "bg-[#1a73e8] text-white dark:bg-[#8ab4f8] dark:text-[#041e49]"
                            : "bg-[#f8f9fa] dark:bg-[#131314] border border-[#e8eaed] dark:border-[#3c4043]"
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
