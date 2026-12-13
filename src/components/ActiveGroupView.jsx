import React, { useEffect, useRef, useState } from "react";
import { Send, Check, X, Clock, Users, CheckCircle2, Receipt } from "lucide-react";
import { PLATFORMS, isGroupActive } from "../constants/platforms";
import {
  sendGroupMessage,
  sendSystemGroupMessage,
  subscribeGroupMessages,
} from "../services/groupService";
import {
  calculateBillSplit,
  formatBillSplitMessage,
} from "../services/billSplit";

export default function ActiveGroupView({
  user,
  profile,
  activeGroup,
  incomingRequests,
  onRespondRequest,
  onCloseGroup,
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
  const [taxesInput, setTaxesInput] = useState("0");
  const [discountInput, setDiscountInput] = useState("0");
  const [sendingSplit, setSendingSplit] = useState(false);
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
      <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-8 text-center">
        <h2 className="text-lg font-medium">No active group</h2>
        <p className="mt-1.5 text-sm text-[#5f6368] dark:text-[#9aa0a6]">
          Join an order nearby or create your own to start pooling delivery fees.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onGoToNearby}
            className="h-10 px-5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
          >
            Browse nearby
          </button>
          <button
            type="button"
            onClick={onGoToCreate}
            className="h-10 px-5 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium"
          >
            Create order
          </button>
        </div>
      </div>
    );
  }

  const isCreator =
    activeGroup.creatorId === user.uid || activeGroup.ownerId === user.uid;
  const stillActive = isGroupActive(activeGroup, nowMs);
  const hasFormedExpiry = typeof activeGroup.activeGroupExpiresAt === "number";
  const groupExpiry = hasFormedExpiry
    ? activeGroup.activeGroupExpiresAt
    : activeGroup.expiresAtMs || 0;
  const minsLeft = Math.max(0, Math.ceil((groupExpiry - nowMs) / 60000));
  const platformMeta = PLATFORMS.find((p) => p.id === activeGroup.platform);
  const members = Array.isArray(activeGroup.members) ? activeGroup.members : [];
  const memberCount = Math.max(1, members.length || activeGroup.memberIds?.length || 1);
  const feeSplit = Math.round((activeGroup.deliveryFee || 0) / memberCount);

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

  const handleClose = async () => {
    setClosing(true);
    try {
      await onCloseGroup({
        orderId: activeGroup.orderId,
        groupId: activeGroup.id,
      });
    } finally {
      setClosing(false);
    }
  };

  const combinedCartTotal = members.reduce(
    (sum, m) => sum + (Number(m.amount) || 0),
    0
  );
  const previewTaxes = Math.max(0, Number(taxesInput) || 0);
  const previewDiscount = Math.max(0, Number(discountInput) || 0);
  const previewGrandTotal = Math.max(
    0,
    Math.round(combinedCartTotal + previewTaxes - previewDiscount)
  );

  const hasPreviousBillSplit = messages.some(
    (m) => m.senderId === "system" && m.type === "bill_split"
  );

  const handleOpenSplitModal = () => {
    setTaxesInput("0");
    setDiscountInput("0");
    setShowSplitModal(true);
  };

  const handleSubmitBillSplit = async (e) => {
    e.preventDefault();
    if (!isCreator || !stillActive) return;
    setSendingSplit(true);
    try {
      const split = calculateBillSplit({
        members,
        totalTaxesAndFees: previewTaxes,
        totalCouponDiscount: previewDiscount,
        hostUid: activeGroup.creatorId || activeGroup.ownerId || user.uid,
      });
      const text = formatBillSplitMessage(split, hasPreviousBillSplit);
      await sendSystemGroupMessage({
        groupId: activeGroup.id,
        type: "bill_split",
        billData: {
          ...split,
          isUpdated: hasPreviousBillSplit,
        },
        text,
      });
      setShowSplitModal(false);
    } finally {
      setSendingSplit(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Group Summary Header */}
      <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                style={{
                  backgroundColor: platformMeta?.accent || "#1a73e8",
                  color: platformMeta?.text || "#ffffff",
                }}
              >
                {platformMeta?.name || activeGroup.platform}
              </span>
              <span className="text-xs text-[#5f6368] dark:text-[#9aa0a6] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {!stillActive
                  ? "Expired"
                  : hasFormedExpiry
                  ? `${minsLeft}m remaining`
                  : "Open for joiners"}
              </span>
              <span className="text-xs text-[#5f6368] dark:text-[#9aa0a6] inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {memberCount} member{memberCount > 1 ? "s" : ""}
              </span>
            </div>

            <p className="mt-2 text-base font-medium">
              Cart: ₹{activeGroup.currentCart || 0} / ₹{activeGroup.targetCart || 0}
              <span className="ml-3 text-xs font-normal text-[#5f6368] dark:text-[#9aa0a6]">
                Delivery split: ₹{feeSplit} each
              </span>
            </p>
          </div>

          {isCreator && stillActive && (
            <button
              type="button"
              onClick={handleClose}
              disabled={closing}
              className="h-9 px-4 rounded-full bg-[#e6f4ea] dark:bg-[#1e4620] text-[#137333] dark:text-[#81c995] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-60 self-start sm:self-auto"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{closing ? "Closing..." : "Complete & close"}</span>
            </button>
          )}
        </div>

        {/* Members */}
        <div className="mt-4 pt-3 border-t border-[#e8eaed] dark:border-[#282a2c] flex flex-wrap gap-2">
          {members.map((m) => (
            <div
              key={m.uid}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#131314] border border-[#e8eaed] dark:border-[#3c4043] text-xs"
            >
              <span className="font-medium">{m.name}</span>
              <span className="text-[#5f6368] dark:text-[#9aa0a6]">
                {" "}
                · ₹{m.amount}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Incoming Requests (Creator only) */}
      {isCreator && pendingForThisGroup.length > 0 && (
        <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] p-5 space-y-3">
          <h3 className="text-sm font-medium">
            Join requests ({pendingForThisGroup.length})
          </h3>
          {pendingForThisGroup.map((req) => (
            <div
              key={req.id}
              className="rounded-xl bg-white dark:bg-[#131314] border border-[#e8eaed] dark:border-[#3c4043] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-sm font-medium">{req.requesterName}</p>
                  {req.requesterGender && (
                    <span className="px-2 py-0.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] text-[10px] font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                      {req.requesterGender}
                    </span>
                  )}
                  <span className="text-xs font-normal text-[#1a73e8] dark:text-[#8ab4f8]">
                    · ₹{req.contributionAmount}
                  </span>
                </div>
                <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] truncate">
                  {req.requesterAddress}
                  {req.itemNote ? ` · "${req.itemNote}"` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={respondingId === req.id}
                  onClick={() => handleRespond(req, "rejected")}
                  className="h-8 px-3.5 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium text-[#c5221f] dark:text-[#f28b82] hover:bg-[#fce8e6] dark:hover:bg-[#5c2b29] inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  disabled={respondingId === req.id}
                  onClick={() => handleRespond(req, "accepted")}
                  className="h-8 px-3.5 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Accept</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Real-time Group Chat */}
      <div className="rounded-2xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#1e1f20] flex flex-col h-[380px]">
        <div className="px-5 py-3 border-b border-[#e8eaed] dark:border-[#282a2c] flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]">
            Group chat
          </span>
          {isCreator && stillActive && (
            <button
              type="button"
              onClick={handleOpenSplitModal}
              className="h-7 px-3 rounded-full bg-[#e8f0fe] dark:bg-[#1a73e8]/25 text-[#1a73e8] dark:text-[#8ab4f8] text-[11px] font-medium inline-flex items-center gap-1.5 hover:bg-[#d2e3fc] dark:hover:bg-[#1a73e8]/35"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Split Bill</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {messages.length === 0 ? (
            <p className="text-xs text-[#5f6368] dark:text-[#9aa0a6] text-center py-8">
              Coordinate your cart items and delivery drop-off here.
            </p>
          ) : (
            messages.map((msg) => {
              if (msg.senderId === "system") {
                return (
                  <div
                    key={msg.id}
                    className="rounded-2xl border border-[#d2e3fc] dark:border-[#1a73e8]/40 bg-[#e8f0fe]/60 dark:bg-[#131314] p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1a73e8] dark:text-[#8ab4f8]">
                      <Receipt className="w-3.5 h-3.5" />
                      <span>
                        {msg.billData?.isUpdated
                          ? "Updated Bill Split"
                          : msg.senderName || "OrderNearMe Bot"}
                      </span>
                    </div>
                    <p className="whitespace-pre-line text-[#1f1f1f] dark:text-[#e3e3e3] leading-relaxed">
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
                        : "bg-white dark:bg-[#131314] border border-[#e8eaed] dark:border-[#3c4043]"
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
            className="p-3 border-t border-[#e8eaed] dark:border-[#282a2c] flex items-center gap-2"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Message group..."
              className="flex-1 h-10 px-4 rounded-full border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8]"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="p-3 border-t border-[#e8eaed] dark:border-[#282a2c] text-center text-xs text-[#5f6368] dark:text-[#9aa0a6]">
            This group has expired. Chat is read-only.
          </div>
        )}
      </div>

      {/* Host-only Split Bill Modal */}
      {showSplitModal && isCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[400px] rounded-3xl border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#1e1f20] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium">Split Bill</h3>
              <button
                type="button"
                onClick={() => setShowSplitModal(false)}
                className="p-1.5 rounded-full text-[#5f6368] hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitBillSplit} className="space-y-4">
              {/* Combined Cart Read-Only Preview */}
              <div className="rounded-2xl border border-[#e8eaed] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                  Combined Cart ({members.length} members)
                </span>
                <span className="text-sm font-semibold">₹{combinedCartTotal}</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                  Total Taxes &amp; Fees (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={taxesInput}
                  onChange={(e) => setTaxesInput(e.target.value)}
                  placeholder="0"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6] mb-1.5">
                  Coupon / Discount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  placeholder="0"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#dadce0] dark:border-[#3c4043] bg-[#f8f9fa] dark:bg-[#131314] text-sm focus:outline-none focus:border-[#1a73e8] dark:focus:border-[#8ab4f8]"
                />
              </div>

              <div className="rounded-2xl bg-[#e8f0fe]/60 dark:bg-[#1a73e8]/15 px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[#1a73e8] dark:text-[#8ab4f8]">
                  Grand Total
                </span>
                <span className="text-sm font-semibold text-[#1a73e8] dark:text-[#8ab4f8]">
                  ₹{previewGrandTotal}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSplitModal(false)}
                  className="flex-1 h-10 rounded-full border border-[#dadce0] dark:border-[#3c4043] text-xs font-medium hover:bg-[#f1f3f4] dark:hover:bg-[#282a2c]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingSplit}
                  className="flex-1 h-10 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] text-white text-xs font-medium disabled:opacity-60"
                >
                  {sendingSplit ? "Sending..." : "Calculate & Send to Chat"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
