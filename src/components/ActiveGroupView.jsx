import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Send,
  Check,
  X,
  Clock,
  Users,
  CheckCircle2,
  Receipt,
  Copy,
  AlertTriangle,
} from "lucide-react";
import { PLATFORMS, isGroupActive } from "../constants/platforms";
import {
  saveGroupBillSplit,
  sendGroupMessage,
  sendSystemGroupMessage,
  subscribeGroupMessages,
  toggleBillMemberPaid,
  updateGroupOrderStage,
} from "../services/groupService";
import {
  calculateBillSplit,
  formatBillSplitMessage,
} from "../services/billSplit";
import UserRatingBadge from "./UserRatingBadge";

const ORDER_STAGES = ["Ordering", "Order Placed", "Arrived at Gate"];

export default function ActiveGroupView({
  user,
  profile,
  activeGroup,
  incomingRequests = [],
  onRespondRequest,
  onCloseGroup,
  onBack,
  onGoToNearby,
  onGoToCreate,
}) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [respondingId, setRespondingId] = useState("");
  const [closing, setClosing] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());

  const [showSplitModal, setShowSplitModal] = useState(false);
  const [editableCarts, setEditableCarts] = useState({});
  const [taxesInput, setTaxesInput] = useState("0");
  const [discountInput, setDiscountInput] = useState("0");
  const [upiInput, setUpiInput] = useState("");
  const [sendingSplit, setSendingSplit] = useState(false);

  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [copiedUpiId, setCopiedUpiId] = useState("");
  const [togglingPaidUid, setTogglingPaidUid] = useState("");

  const chatEndRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!activeGroup?.id) {
      setMessages([]);
      return;
    }
    const unsub = subscribeGroupMessages(activeGroup.id, setMessages);
    return () => unsub();
  }, [activeGroup?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (!activeGroup) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-8 text-center">
        <h2 className="text-lg font-semibold text-[#0F172A]">No active group</h2>
        <p className="mt-1.5 text-sm text-[#475569]">
          Join an order nearby or create your own to start pooling.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onGoToNearby}
            className="h-10 px-5 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
          >
            Browse nearby
          </button>
          <button
            type="button"
            onClick={onGoToCreate}
            className="h-10 px-5 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm"
          >
            Create order
          </button>
        </div>
      </div>
    );
  }

  const hostUid = activeGroup.creatorId || activeGroup.ownerId;
  const isCreator = hostUid === user.uid;
  const stillActive = isGroupActive(activeGroup, nowMs);
  const hasFormedExpiry = typeof activeGroup.activeGroupExpiresAt === "number";
  const groupExpiry = hasFormedExpiry
    ? activeGroup.activeGroupExpiresAt
    : activeGroup.expiresAtMs || 0;
  const minsLeft = Math.max(0, Math.ceil((groupExpiry - nowMs) / 60000));
  const platformMeta = PLATFORMS.find((p) => p.id === activeGroup.platform);
  const members = Array.isArray(activeGroup.members)
    ? activeGroup.members.filter(Boolean)
    : [];
  const memberCount = Math.max(
    1,
    members.length || activeGroup.memberIds?.length || 1
  );

  const pendingForThisGroup = incomingRequests.filter(
    (r) => r.status === "pending" && r.orderId === activeGroup.orderId
  );

  const handleSend = async (e) => {
    e.preventDefault();
    if (!stillActive || !text.trim()) return;
    setSending(true);
    try {
      await sendGroupMessage({
        groupId: activeGroup.id,
        user,
        profile,
        text,
      });
      setText("");
    } finally {
      setSending(false);
    }
  };

  const handleRespond = async (req, decision) => {
    setRespondingId(req.id);
    try {
      await onRespondRequest({ req, decision });
    } finally {
      setRespondingId("");
    }
  };

  const handleConfirmClose = async () => {
    setClosing(true);
    try {
      await onCloseGroup({
        orderId: activeGroup.orderId,
        groupId: activeGroup.id,
      });
      setShowCloseConfirm(false);
    } finally {
      setClosing(false);
    }
  };

  const handleStageClick = async (stage) => {
    if (!isCreator || !stillActive || activeGroup.orderStage === stage) return;
    setUpdatingStage(true);
    try {
      await updateGroupOrderStage({ groupId: activeGroup.id, stage });
    } finally {
      setUpdatingStage(false);
    }
  };

  const handleOpenSplitModal = () => {
    const initialCarts = {};
    for (const m of members) {
      initialCarts[m.uid] = String(Number(m.amount) || 0);
    }
    setEditableCarts(initialCarts);
    setTaxesInput(String(activeGroup.billSplit?.taxes ?? 0));
    setDiscountInput(String(activeGroup.billSplit?.discount ?? 0));
    let savedUpi = activeGroup.billSplit?.hostUpiId || "";
    if (!savedUpi) {
      try {
        savedUpi = localStorage.getItem(`onm_upi_${user.uid}`) || "";
      } catch {
        // Ignore storage error
      }
    }
    setUpiInput(savedUpi);
    setShowSplitModal(true);
  };

  const editedMembersList = members.map((m) => ({
    ...m,
    amount: Math.max(0, Number(editableCarts[m.uid] ?? m.amount) || 0),
  }));
  const previewCombinedCart = editedMembersList.reduce(
    (sum, m) => sum + m.amount,
    0
  );
  const previewTaxes = Math.max(0, Number(taxesInput) || 0);
  const previewDiscount = Math.max(0, Number(discountInput) || 0);
  const previewGrandTotal = Math.max(
    0,
    Math.round(previewCombinedCart + previewTaxes - previewDiscount)
  );

  const hasPreviousBillSplit =
    Boolean(activeGroup.billSplit) ||
    messages.some((m) => m.senderId === "system" && m.type === "bill_split");

  const handleSubmitBillSplit = async (e) => {
    e.preventDefault();
    if (!isCreator || !stillActive) return;
    setSendingSplit(true);
    try {
      const trimmedUpi = upiInput.trim();
      if (trimmedUpi) {
        try {
          localStorage.setItem(`onm_upi_${user.uid}`, trimmedUpi);
        } catch {
          // Ignore storage error
        }
      }

      const split = calculateBillSplit({
        members: editedMembersList,
        totalTaxesAndFees: previewTaxes,
        totalCouponDiscount: previewDiscount,
        hostUid: hostUid || user.uid,
        hostUpiId: trimmedUpi,
      });

      const billPayload = {
        ...split,
        isUpdated: hasPreviousBillSplit,
      };
      const fallbackText = formatBillSplitMessage(split, hasPreviousBillSplit);

      await saveGroupBillSplit({
        groupId: activeGroup.id,
        billSplit: billPayload,
      });
      await sendSystemGroupMessage({
        groupId: activeGroup.id,
        type: "bill_split",
        billData: billPayload,
        text: fallbackText,
      });
      setShowSplitModal(false);
    } finally {
      setSendingSplit(false);
    }
  };

  const handleCopyUpi = async (upi, msgId) => {
    if (!upi) return;
    try {
      await navigator.clipboard.writeText(upi);
      setCopiedUpiId(msgId);
      setTimeout(() => setCopiedUpiId(""), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleTogglePaid = async (billSplit, memberUid) => {
    if (!isCreator || !billSplit) return;
    setTogglingPaidUid(memberUid);
    try {
      await toggleBillMemberPaid({
        groupId: activeGroup.id,
        billSplit,
        memberUid,
      });
    } finally {
      setTogglingPaidUid("");
    }
  };

  const unpaidMembersCount = Array.isArray(activeGroup.billSplit?.items)
    ? activeGroup.billSplit.items.filter((it) => !it.isHost && !it.paid).length
    : 0;

  return (
    <div className="flex flex-col min-h-[calc(100vh-11.5rem)] gap-3">
      {/* Top Room Summary Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-4 sm:p-5 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to Rooms"
                className="mt-0.5 w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center shrink-0 text-[#475569]"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold shadow-sm"
                  style={{
                    backgroundColor: platformMeta?.accent || "#1A73E8",
                    color: platformMeta?.text || "#ffffff",
                  }}
                >
                  {platformMeta?.name || activeGroup.platform}
                </span>
                {activeGroup.orderStage && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[11px] font-semibold">
                    {activeGroup.orderStage}
                  </span>
                )}
                <span className="text-xs text-[#475569] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#94A3B8]" />
                  {!stillActive
                    ? "Expired"
                    : hasFormedExpiry
                    ? `${minsLeft}m remaining`
                    : "Open for joiners"}
                </span>
                <span className="text-xs text-[#475569] inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#94A3B8]" />
                  {memberCount} member{memberCount > 1 ? "s" : ""}
                </span>
              </div>

              <p className="mt-1.5 text-sm sm:text-base font-semibold text-[#0F172A]">
                Cart: ₹{activeGroup.currentCart || 0} / ₹
                {activeGroup.targetCart || 0}
              </p>
            </div>
          </div>

          {isCreator && stillActive && (
            <button
              type="button"
              onClick={() => setShowCloseConfirm(true)}
              disabled={closing}
              className="h-9 px-4 rounded-full bg-[#DCFCE7] hover:bg-[#bbf7d0] text-[#16A34A] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 self-start sm:self-auto"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete &amp; close</span>
            </button>
          )}
        </div>

        {/* Members with subtle Host badge */}
        <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-wrap gap-2">
          {members.map((m) => {
            const memberIsHost = m.role === "creator" || m.uid === hostUid;
            return (
              <div
                key={m.uid}
                className="px-3 py-1 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-xs inline-flex items-center gap-1.5"
              >
                <span className="font-medium text-[#0F172A]">{m.name}</span>
                {memberIsHost && (
                  <span className="px-1.5 py-0.5 rounded-md bg-[#E8F0FE] text-[#1967D2] text-[10px] font-semibold">
                    Host
                  </span>
                )}
                <span className="text-[#475569]">· ₹{m.amount}</span>
              </div>
            );
          })}
        </div>

        {/* Host-only 1-Tap Order Status Chips */}
        {isCreator && stillActive && (
          <div className="mt-3 pt-3 border-t border-slate-200/70 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-[#475569]">
              Status:
            </span>
            {ORDER_STAGES.map((stage) => {
              const active = activeGroup.orderStage === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  disabled={updatingStage}
                  onClick={() => handleStageClick(stage)}
                  className={`h-7 px-3 rounded-full border text-[11px] font-medium transition-colors ${
                    active
                      ? "border-[#1A73E8] bg-[#1A73E8] text-white shadow-sm"
                      : "border-slate-200 bg-white text-[#475569] hover:bg-slate-50"
                  }`}
                >
                  {stage}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Pending Incoming Requests (Creator only) */}
      {isCreator && pendingForThisGroup.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-4 space-y-2.5 shrink-0">
          <h3 className="text-xs font-semibold text-[#0F172A]">
            Join requests ({pendingForThisGroup.length})
          </h3>
          {pendingForThisGroup.map((req) => (
            <div
              key={req.id}
              className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-sm font-semibold text-[#0F172A]">{req.requesterName}</p>
                  <UserRatingBadge uid={req.requesterId} />
                  {req.requesterGender && (
                    <span className="px-2 py-0.5 rounded-full border border-slate-200 bg-white text-[10px] font-medium text-[#475569]">
                      {req.requesterGender}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-[#1A73E8]">
                    · ₹{req.contributionAmount}
                  </span>
                </div>
                <p className="text-xs text-[#475569] truncate">
                  {req.requesterAddress}
                  {req.itemNote ? ` · "${req.itemNote}"` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={respondingId === req.id}
                  onClick={() => handleRespond(req, "rejected")}
                  className="h-8 px-3.5 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#DC2626] hover:bg-[#FEE2E2] inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  disabled={respondingId === req.id}
                  onClick={() => handleRespond(req, "accepted")}
                  className="h-8 px-3.5 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Accept</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full-Height Group Chat Container */}
      <div className="flex-1 min-h-[320px] rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200/70 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-semibold text-[#475569]">
            Group chat
          </span>
          {isCreator && stillActive && (
            <button
              type="button"
              onClick={handleOpenSplitModal}
              className="h-7 px-3 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[11px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#d2e3fc]"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Split Bill</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <p className="text-xs text-[#94A3B8] text-center py-8">
              Coordinate your cart items and delivery drop-off here.
            </p>
          ) : (
            messages.map((msg) => {
              if (msg.senderId === "system" && msg.type === "bill_split" && msg.billData) {
                const hasMatchingLiveSplit =
                  Boolean(activeGroup.billSplit) &&
                  Boolean(msg.billData?.splitId) &&
                  activeGroup.billSplit.splitId === msg.billData.splitId;
                const liveSplit = hasMatchingLiveSplit
                  ? activeGroup.billSplit
                  : msg.billData;
                const isLatestSplit = hasMatchingLiveSplit;

                return (
                  <div
                    key={msg.id}
                    className="rounded-2xl border border-blue-100 bg-[#F8FAFC] p-4 space-y-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1967D2]">
                        <Receipt className="w-4 h-4" />
                        <span>
                          OrderNearMe Bot ·{" "}
                          {liveSplit.isUpdated ? "Updated Bill Split" : "Bill Split"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase tracking-wide text-[#94A3B8] block">
                          Grand Total
                        </span>
                        <span className="text-base font-bold text-[#0F172A]">
                          ₹{liveSplit.grandTotal}
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#475569] flex flex-wrap gap-x-3 gap-y-1 pb-2.5 border-b border-slate-200/80">
                      <span>Cart ₹{liveSplit.totalCart}</span>
                      <span>+ Taxes &amp; Fees ₹{liveSplit.taxes}</span>
                      <span>- Coupon ₹{liveSplit.discount}</span>
                    </div>

                    <div className="space-y-2">
                      {(liveSplit.items || []).map((item) => (
                        <div
                          key={item.uid}
                          className="rounded-xl bg-white border border-slate-200/70 px-3 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F172A] truncate">
                              {item.name}
                              {item.isHost && (
                                <span className="ml-1.5 text-[10px] font-semibold text-[#1967D2]">
                                  (Host)
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-[#475569] truncate">
                              Cart ₹{item.cart} + ₹{item.taxShare} fees - ₹
                              {item.discountShare} coupon · {item.sharePercent}%
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {item.isHost ? (
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-[#0F172A]">
                                ₹{item.finalPayable}
                              </span>
                            ) : (
                              <>
                                <span className="px-2.5 py-1 rounded-full bg-[#E8F0FE] text-[#1967D2] text-xs font-semibold">
                                  Pay Host ₹{item.finalPayable}
                                </span>
                                {isCreator && isLatestSplit ? (
                                  <button
                                    type="button"
                                    disabled={togglingPaidUid === item.uid}
                                    onClick={() =>
                                      handleTogglePaid(liveSplit, item.uid)
                                    }
                                    title="Toggle paid status"
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                                      item.paid
                                        ? "bg-[#DCFCE7] text-[#16A34A]"
                                        : "bg-[#FEF3C7] text-[#D97706]"
                                    }`}
                                  >
                                    {item.paid ? "Paid" : "Pending"}
                                  </button>
                                ) : (
                                  <span
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                                      item.paid
                                        ? "bg-[#DCFCE7] text-[#16A34A]"
                                        : "bg-[#FEF3C7] text-[#D97706]"
                                    }`}
                                  >
                                    {item.paid ? "Paid" : "Pending"}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {liveSplit.hostUpiId && (
                      <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#475569] truncate">
                          UPI: <strong className="text-[#0F172A]">{liveSplit.hostUpiId}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyUpi(liveSplit.hostUpiId, msg.id)}
                          className="h-7 px-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-[#0F172A] inline-flex items-center gap-1 shrink-0"
                        >
                          <Copy className="w-3 h-3" />
                          <span>
                            {copiedUpiId === msg.id ? "Copied!" : "Copy UPI ID"}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              if (msg.senderId === "system") {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="px-3 py-1 rounded-full border border-slate-200/80 bg-[#F8FAFC] text-[11px] text-[#475569]">
                      {msg.text}
                    </span>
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
                        ? "bg-[#1A73E8] text-white shadow-sm"
                        : "bg-[#F8FAFC] border border-slate-200/80 text-[#0F172A]"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={chatEndRef} />
        </div>

        {stillActive ? (
          <form
            onSubmit={handleSend}
            className="sticky bottom-0 p-3 border-t border-slate-200/70 bg-white/90 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Message group..."
              className="flex-1 h-10 px-4 rounded-full border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1A73E8]"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white flex items-center justify-center shadow-sm disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="p-3 border-t border-slate-200/70 text-center text-xs text-[#94A3B8] shrink-0">
            This group has expired. Chat is read-only.
          </div>
        )}
      </div>

      {/* Host-only Split Bill Modal */}
      {showSplitModal && isCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[430px] max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-[#0F172A]">Split Bill</h3>
              <button
                type="button"
                onClick={() => setShowSplitModal(false)}
                className="p-1.5 rounded-full text-[#475569] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitBillSplit} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#475569]">
                    Member Cart Amounts (₹)
                  </label>
                  <span className="text-xs font-semibold text-[#0F172A]">
                    Total: ₹{previewCombinedCart}
                  </span>
                </div>

                <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                  {members.map((m) => {
                    const memberIsHost =
                      m.role === "creator" || m.uid === hostUid;
                    return (
                      <div
                        key={m.uid}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2"
                      >
                        <span className="text-xs font-medium text-[#0F172A] truncate">
                          {m.name}
                          {memberIsHost ? " (Host)" : ""}
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={editableCarts[m.uid] ?? ""}
                          onChange={(e) =>
                            setEditableCarts((prev) => ({
                              ...prev,
                              [m.uid]: e.target.value,
                            }))
                          }
                          className="w-24 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A] text-right focus:outline-none focus:border-[#1A73E8]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1.5">
                    Total Taxes &amp; Fees (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={taxesInput}
                    onChange={(e) => setTaxesInput(e.target.value)}
                    placeholder="0"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1.5">
                    Coupon / Discount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder="0"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Host UPI ID (optional)
                </label>
                <input
                  type="text"
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  placeholder="e.g. name@okicici"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1A73E8]"
                />
              </div>

              <div className="rounded-2xl bg-[#E8F0FE] px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#1967D2]">Grand Total</span>
                <span className="text-sm font-bold text-[#1967D2]">
                  ₹{previewGrandTotal}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSplitModal(false)}
                  className="flex-1 h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingSplit}
                  className="flex-1 h-10 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm disabled:opacity-60"
                >
                  {sendingSplit ? "Sending..." : "Calculate & Send to Chat"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete & Close Confirmation Modal */}
      {showCloseConfirm && isCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-[390px] rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-semibold text-[#0F172A]">Complete &amp; close group?</h3>
            <p className="text-xs sm:text-sm text-[#475569]">
              This will end the active group chat and hide the Active Order shortcut for all members.
            </p>

            {unpaidMembersCount > 0 && (
              <div className="rounded-xl bg-[#FEF3C7] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#D97706]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {unpaidMembersCount} member{unpaidMembersCount > 1 ? "s" : ""}{" "}
                  {unpaidMembersCount > 1 ? "haven't" : "hasn't"} been marked as paid yet. Close anyway?
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCloseConfirm(false)}
                disabled={closing}
                className="flex-1 h-10 rounded-full border border-slate-200 bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClose}
                disabled={closing}
                className="flex-1 h-10 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-medium shadow-sm disabled:opacity-60"
              >
                {closing ? "Closing..." : "Yes, close group"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
