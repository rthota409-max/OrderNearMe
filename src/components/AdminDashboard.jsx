import React, { useCallback, useEffect, useMemo, useState } from "react";
import { signInWithPopup } from "firebase/auth";
import {
  ShieldCheck,
  RefreshCw,
  LogOut,
  Users,
  Ban,
  ShoppingBag,
  MessageSquare,
  Star,
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Send,
  AlertTriangle,
  Lock,
} from "lucide-react";
import { auth, googleProvider } from "../firebase";
import {
  ADMIN_AUTH_EMAIL,
  adminAddRating,
  adminCreateOrder,
  adminCreateUser,
  adminDeleteGroup,
  adminDeleteGroupMessage,
  adminDeleteOrder,
  adminDeleteRating,
  adminDeleteUser,
  adminFetchGroupMessages,
  adminForceCloseGroup,
  adminForceCloseOrder,
  adminPostNotice,
  adminToggleBlockUser,
  adminUpdateGroup,
  adminUpdateOrder,
  adminUpdateRating,
  adminUpdateUser,
  fetchAllAdminData,
} from "../services/adminService";
import { formatPlatformName, formatScheduledDateTime } from "../constants/platforms";

function fmtTime(ms) {
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export default function AdminDashboard({ firebaseUser, onLogOut }) {
  const [tab, setTab] = useState("users");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [data, setData] = useState({
    users: [],
    ratings: [],
    orders: [],
    groups: [],
  });

  // Users tab state
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [editingUser, setEditingUser] = useState(null);
  const [addingUser, setAddingUser] = useState(false);
  const [blockingUser, setBlockingUser] = useState(null);
  const [blockReason, setBlockReason] = useState("");
  const [deletingUser, setDeletingUser] = useState(null);
  const [cleanupOnDelete, setCleanupOnDelete] = useState(true);

  // Ratings tab state
  const [editingRating, setEditingRating] = useState(null);
  const [addingRating, setAddingRating] = useState(false);
  const [deletingRating, setDeletingRating] = useState(null);

  // Orders tab state
  const [editingOrder, setEditingOrder] = useState(null);
  const [addingOrder, setAddingOrder] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState(null);

  // Groups tab state
  const [inspectingGroup, setInspectingGroup] = useState(null);
  const [groupMessages, setGroupMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [noticeText, setNoticeText] = useState("");
  const [editingGroup, setEditingGroup] = useState(null);
  const [deletingGroup, setDeletingGroup] = useState(null);

  const isFirebaseAdmin =
    firebaseUser?.email?.toLowerCase() === ADMIN_AUTH_EMAIL.toLowerCase();

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? "" : p)), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAllAdminData();
      setData(res);
    } catch (err) {
      setError(
        err?.message ||
          "Failed to load Firestore data. Connect your admin Google account if rules require it."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, isFirebaseAdmin]);

  const handleConnectAdminGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify("Google account connected.");
    } catch (err) {
      setError(err?.message || "Could not sign in with Google.");
    }
  };

  const userNameMap = useMemo(() => {
    const map = new Map();
    for (const u of data.users) {
      map.set(u.uid || u.id, u.name || u.email || u.uid);
    }
    return map;
  }, [data.users]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return data.users.filter((u) => {
      if (userFilter === "active" && u.isBlocked) return false;
      if (userFilter === "blocked" && !u.isBlocked) return false;
      if (!q) return true;
      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.address || "").toLowerCase().includes(q) ||
        (u.uid || u.id || "").toLowerCase().includes(q)
      );
    });
  }, [data.users, userSearch, userFilter]);

  const metrics = useMemo(() => {
    const blocked = data.users.filter((u) => u.isBlocked).length;
    const activeOrders = data.orders.filter((o) =>
      ["open", "waiting", "scheduled", "matched"].includes(o.status)
    ).length;
    return [
      { label: "Total Users", value: data.users.length, icon: Users, color: "text-[#1A73E8] bg-[#E8F0FE]" },
      { label: "Blocked Users", value: blocked, icon: Ban, color: "text-[#DC2626] bg-[#FEE2E2]" },
      { label: "Active / Scheduled", value: activeOrders, icon: ShoppingBag, color: "text-[#16A34A] bg-[#DCFCE7]" },
      { label: "Group Rooms", value: data.groups.length, icon: MessageSquare, color: "text-[#7C3AED] bg-purple-100" },
      { label: "Total Ratings", value: data.ratings.length, icon: Star, color: "text-[#D97706] bg-[#FEF3C7]" },
    ];
  }, [data]);

  const openInspectGroup = async (group) => {
    setInspectingGroup(group);
    setLoadingMsgs(true);
    try {
      const msgs = await adminFetchGroupMessages(group.id);
      setGroupMessages(msgs);
    } finally {
      setLoadingMsgs(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1F5FB] via-[#F8FBFF] to-[#E6F0FE] text-[#0F172A] pb-12">
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/80 backdrop-blur-xl border-b border-slate-200/70">
        <div className="max-w-6xl h-full mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1A73E8] text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">ONM Admin Panel</span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[11px] font-semibold">
                Moderation &amp; Controls
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="h-9 px-3.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#475569] inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onLogOut}
              className="h-9 px-4 rounded-full bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {!isFirebaseAdmin && (
          <div className="rounded-2xl border border-amber-200 bg-[#FEF3C7]/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-900">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Connect Admin Firebase Session ({ADMIN_AUTH_EMAIL})
                </p>
                <p className="text-amber-800">
                  Firestore security rules restrict full admin reads &amp; writes to {ADMIN_AUTH_EMAIL}. Sign in with that Google account to manage live data.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleConnectAdminGoogle}
              className="h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold shrink-0"
            >
              Connect Google ({ADMIN_AUTH_EMAIL})
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-[#FEE2E2] px-4 py-3 text-xs text-[#DC2626]">
            {error}
          </div>
        )}

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.label}
                className="rounded-2xl border border-slate-200/80 bg-white/90 backdrop-blur-md shadow-sm p-4 flex items-center gap-3"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${m.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xl font-bold tabular-nums text-[#0F172A]">{m.value}</p>
                  <p className="text-[11px] font-medium text-[#64748B]">{m.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { id: "users", label: `Users (${data.users.length})` },
            { id: "ratings", label: `Ratings (${data.ratings.length})` },
            { id: "orders", label: `Orders (${data.orders.length})` },
            { id: "groups", label: `Group Chats (${data.groups.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-9 px-4 rounded-full text-xs font-semibold border transition-all ${
                tab === t.id
                  ? "bg-[#1A73E8] border-[#1A73E8] text-white shadow-sm"
                  : "bg-white/90 border-slate-200 text-[#475569] hover:bg-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* USERS TAB */}
        {tab === "users" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-md">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, location, UID..."
                    className="w-full h-10 pl-10 pr-4 rounded-full border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:border-[#1A73E8]"
                  />
                </div>
                {["all", "active", "blocked"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setUserFilter(f)}
                    className={`h-9 px-3.5 rounded-full text-xs font-medium border capitalize ${
                      userFilter === f
                        ? "bg-[#E8F0FE] border-blue-200 text-[#1967D2]"
                        : "bg-white border-slate-200 text-[#475569]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAddingUser(true)}
                className="h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add User</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className={`rounded-2xl border bg-white/95 p-4 shadow-sm space-y-3 ${
                    u.isBlocked ? "border-red-200" : "border-slate-200/80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-[#0F172A] truncate">
                          {u.name || "Unnamed User"}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            u.isBlocked
                              ? "bg-[#FEE2E2] text-[#DC2626]"
                              : "bg-[#DCFCE7] text-[#16A34A]"
                          }`}
                        >
                          {u.isBlocked ? "Blocked" : "Active"}
                        </span>
                        {u.gender && (
                          <span className="px-2 py-0.5 rounded-full border border-slate-200 text-[10px] text-[#475569]">
                            {u.gender}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#475569] truncate">{u.email || "No email"}</p>
                      <p className="text-[11px] text-[#94A3B8] truncate font-mono">{u.id}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-[#D97706]">
                        ★ {Number(u.averageRating ?? 5).toFixed(1)} ({u.ratingCount || 0})
                      </p>
                      <p className="text-[10px] text-[#64748B]">{fmtTime(u.createdAtMs)}</p>
                    </div>
                  </div>

                  <div className="text-xs text-[#475569] space-y-0.5 bg-[#F8FAFC] rounded-xl p-2.5 border border-slate-200/60">
                    <p>Location: <span className="font-medium text-[#0F172A]">{u.address || "—"}</span></p>
                    <p>UPI ID: <span className="font-medium text-[#0F172A]">{u.upiId || "—"}</span></p>
                    {u.isBlocked && u.blockedReason && (
                      <p className="text-[#DC2626]">Block reason: {u.blockedReason}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setEditingUser({ ...u })}
                      className="h-8 px-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {u.isBlocked ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminToggleBlockUser(u.id, false);
                          notify(`Unblocked ${u.name || u.id}`);
                          loadData();
                        }}
                        className="h-8 px-3 rounded-full bg-[#DCFCE7] text-[#16A34A] text-xs font-semibold"
                      >
                        Unblock
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setBlockingUser(u);
                          setBlockReason("");
                        }}
                        className="h-8 px-3 rounded-full bg-[#FEF3C7] text-[#D97706] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Ban className="w-3 h-3" />
                        <span>Block</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDeletingUser(u);
                        setCleanupOnDelete(true);
                      }}
                      className="h-8 px-3 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1 ml-auto"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RATINGS TAB */}
        {tab === "ratings" && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAddingRating(true)}
                className="h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Rating</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {data.ratings.map((r) => {
                const fromId = r.fromUserId || r.reviewerId;
                const toId = r.toUserId || r.reviewedUserId;
                return (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-[#0F172A]">
                          {userNameMap.get(fromId) || fromId}
                        </span>
                        <span className="text-xs text-[#64748B]">→</span>
                        <span className="text-xs font-semibold text-[#1A73E8]">
                          {userNameMap.get(toId) || toId}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] text-xs font-bold">
                          {r.stars}★
                        </span>
                        <span className="text-[11px] text-[#94A3B8]">{fmtTime(r.createdAtMs)}</span>
                      </div>
                      {r.reason && <p className="text-xs text-[#475569]">&ldquo;{r.reason}&rdquo;</p>}
                      <p className="text-[10px] font-mono text-[#94A3B8]">Group: {r.groupId || "—"}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingRating({ ...r, toUserId: toId })}
                        className="h-8 px-3 rounded-full border border-slate-200 bg-white text-xs font-medium inline-flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingRating({ ...r, toUserId: toId })}
                        className="h-8 px-3 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAddingOrder(true)}
                className="h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Order</span>
              </button>
            </div>
            <div className="space-y-3">
              {data.orders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E8F0FE] text-[#1967D2] text-xs font-semibold">
                        {formatPlatformName(o.platform)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#475569] text-[11px] font-semibold capitalize">
                        {o.status}
                      </span>
                      {o.orderType === "scheduled" && o.scheduledAt && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[11px] font-semibold">
                          Scheduled: {formatScheduledDateTime(o.scheduledAt)}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-[#0F172A]">
                        Host: {o.creatorName}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569]">
                      Cart: ₹{o.acceptedCartValue ?? o.currentCart ?? o.myAmount ?? 0} / Target: ₹{o.targetCart || 0} · Seats: {o.memberCount || 1}/6 · {o.creatorAddress || "—"}
                    </p>
                    <p className="text-[10px] font-mono text-[#94A3B8]">ID: {o.id} · {fmtTime(o.createdAtMs)}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingOrder({ ...o })}
                      className="h-8 px-3 rounded-full border border-slate-200 bg-white text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {["open", "waiting", "scheduled", "matched"].includes(o.status) && (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminForceCloseOrder(o);
                          notify("Order force-closed.");
                          loadData();
                        }}
                        className="h-8 px-3 rounded-full bg-[#FEF3C7] text-[#D97706] text-xs font-semibold"
                      >
                        Force Close
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeletingOrder(o)}
                      className="h-8 px-3 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GROUP CHATS TAB */}
        {tab === "groups" && (
          <div className="space-y-3">
            {data.groups.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E8F0FE] text-[#1967D2] text-xs font-semibold">
                      {formatPlatformName(g.platform)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#475569] text-[11px] font-semibold capitalize">
                      {g.status}
                    </span>
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Host: {g.creatorName} · {(g.memberIds || []).length} members
                    </span>
                  </div>
                  <p className="text-xs text-[#475569]">
                    Cart: ₹{g.currentCart || 0} / ₹{g.targetCart || 0} · Members:{" "}
                    {(g.members || []).map((m) => m.name).join(", ") || "—"}
                  </p>
                  <p className="text-[10px] font-mono text-[#94A3B8]">ID: {g.id} · {fmtTime(g.createdAtMs)}</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => openInspectGroup(g)}
                    className="h-8 px-3.5 rounded-full bg-[#1A73E8] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Inspect Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingGroup({ ...g })}
                    className="h-8 px-3 rounded-full border border-slate-200 bg-white text-xs font-medium"
                  >
                    Edit
                  </button>
                  {g.status === "active" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await adminForceCloseGroup(g.id);
                        notify("Group force-closed.");
                        loadData();
                      }}
                      className="h-8 px-3 rounded-full bg-[#FEF3C7] text-[#D97706] text-xs font-semibold"
                    >
                      Force Close
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeletingGroup(g)}
                    className="h-8 px-3 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Edit / Add User Modal */}
      {(editingUser || addingUser) && (
        <UserFormModal
          user={editingUser}
          onClose={() => {
            setEditingUser(null);
            setAddingUser(false);
          }}
          onSave={async (form) => {
            if (editingUser) {
              await adminUpdateUser(editingUser.id, form);
              notify("User updated.");
            } else {
              await adminCreateUser(form);
              notify("User created.");
            }
            setEditingUser(null);
            setAddingUser(false);
            loadData();
          }}
        />
      )}

      {/* Block User Modal */}
      {blockingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold">Block {blockingUser.name || blockingUser.id}?</h3>
            <input
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Optional block reason shown to user..."
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setBlockingUser(null)}
                className="h-9 px-4 rounded-full border border-slate-200 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminToggleBlockUser(blockingUser.id, true, blockReason);
                  setBlockingUser(null);
                  notify("User blocked.");
                  loadData();
                }}
                className="h-9 px-4 rounded-full bg-[#DC2626] text-white text-xs font-semibold"
              >
                Confirm Block
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete User Modal */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0" />
              <div>
                <h3 className="text-base font-bold">Delete {deletingUser.name || deletingUser.id}?</h3>
                <p className="text-xs text-[#475569] mt-1">This permanently removes the user document from Firestore.</p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#475569]">
              <input
                type="checkbox"
                checked={cleanupOnDelete}
                onChange={(e) => setCleanupOnDelete(e.target.checked)}
              />
              <span>Also cancel their active open orders &amp; pending join requests</span>
            </label>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="h-9 px-4 rounded-full border border-slate-200 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminDeleteUser(deletingUser.id, cleanupOnDelete);
                  setDeletingUser(null);
                  notify("User deleted.");
                  loadData();
                }}
                className="h-9 px-4 rounded-full bg-[#DC2626] text-white text-xs font-semibold"
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modals */}
      {(editingRating || addingRating) && (
        <RatingFormModal
          rating={editingRating}
          users={data.users}
          onClose={() => {
            setEditingRating(null);
            setAddingRating(false);
          }}
          onSave={async (form) => {
            if (editingRating) {
              await adminUpdateRating(editingRating.id, editingRating.toUserId, form);
              notify("Rating updated & user score recalculated.");
            } else {
              await adminAddRating(form);
              notify("Rating added & user score recalculated.");
            }
            setEditingRating(null);
            setAddingRating(false);
            loadData();
          }}
        />
      )}

      {deletingRating && (
        <ConfirmModal
          title="Delete Rating?"
          body="The target user's average rating and count will be recalculated automatically."
          confirmLabel="Delete Rating"
          onCancel={() => setDeletingRating(null)}
          onConfirm={async () => {
            await adminDeleteRating(deletingRating.id, deletingRating.toUserId);
            setDeletingRating(null);
            notify("Rating deleted.");
            loadData();
          }}
        />
      )}

      {/* Order Modals */}
      {(editingOrder || addingOrder) && (
        <OrderFormModal
          order={editingOrder}
          onClose={() => {
            setEditingOrder(null);
            setAddingOrder(false);
          }}
          onSave={async (form) => {
            if (editingOrder) {
              await adminUpdateOrder(editingOrder.id, form);
              notify("Order updated.");
            } else {
              await adminCreateOrder(form);
              notify("Order created.");
            }
            setEditingOrder(null);
            setAddingOrder(false);
            loadData();
          }}
        />
      )}

      {deletingOrder && (
        <ConfirmModal
          title="Delete Order?"
          body={`Permanently delete ${formatPlatformName(deletingOrder.platform)} order (${deletingOrder.id})?`}
          confirmLabel="Delete Order"
          onCancel={() => setDeletingOrder(null)}
          onConfirm={async () => {
            await adminDeleteOrder(deletingOrder.id);
            setDeletingOrder(null);
            notify("Order deleted.");
            loadData();
          }}
        />
      )}

      {/* Group Edit / Delete Modals */}
      {editingGroup && (
        <GroupFormModal
          group={editingGroup}
          onClose={() => setEditingGroup(null)}
          onSave={async (form) => {
            await adminUpdateGroup(editingGroup.id, form);
            setEditingGroup(null);
            notify("Group updated.");
            loadData();
          }}
        />
      )}

      {deletingGroup && (
        <ConfirmModal
          title="Delete Group Room?"
          body="This permanently deletes the group room and all of its chat messages."
          confirmLabel="Delete Group"
          onCancel={() => setDeletingGroup(null)}
          onConfirm={async () => {
            await adminDeleteGroup(deletingGroup.id);
            setDeletingGroup(null);
            if (inspectingGroup?.id === deletingGroup.id) setInspectingGroup(null);
            notify("Group deleted.");
            loadData();
          }}
        />
      )}

      {/* Inspect Group Chat Drawer */}
      {inspectingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl h-[80vh] rounded-3xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  {formatPlatformName(inspectingGroup.platform)} · {inspectingGroup.creatorName}&apos;s Group
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  {groupMessages.length} messages · Status: {inspectingGroup.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingGroup(null)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#F8FAFC]">
              {loadingMsgs ? (
                <p className="text-xs text-[#64748B] text-center py-6">Loading messages...</p>
              ) : groupMessages.length === 0 ? (
                <p className="text-xs text-[#64748B] text-center py-6">No messages in this room.</p>
              ) : (
                groupMessages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200/80 bg-white p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#0F172A]">
                          {m.senderName || m.senderId}
                        </span>
                        {m.type && (
                          <span className="px-1.5 py-0.5 rounded bg-[#E8F0FE] text-[#1967D2] text-[10px] font-semibold">
                            {m.type}
                          </span>
                        )}
                        <span className="text-[10px] text-[#94A3B8]">{fmtTime(m.createdAtMs)}</span>
                      </div>
                      <p className="text-xs text-[#334155] mt-1 whitespace-pre-wrap break-words">
                        {m.text || "(Bill split / attachment)"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteGroupMessage(inspectingGroup.id, m.id);
                        setGroupMessages((prev) => prev.filter((x) => x.id !== m.id));
                        notify("Message deleted.");
                      }}
                      className="p-1.5 rounded-full text-[#DC2626] hover:bg-[#FEE2E2] shrink-0"
                      title="Delete message"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!noticeText.trim()) return;
                await adminPostNotice(inspectingGroup.id, noticeText);
                setNoticeText("");
                const msgs = await adminFetchGroupMessages(inspectingGroup.id);
                setGroupMessages(msgs);
                notify("Admin notice posted.");
              }}
              className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={noticeText}
                onChange={(e) => setNoticeText(e.target.value)}
                placeholder="Post highlighted Admin Notice into chat..."
                className="flex-1 h-10 px-3.5 rounded-full border border-slate-200 text-xs focus:outline-none focus:border-[#1A73E8]"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Notice</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-full border border-slate-200 bg-white/95 backdrop-blur-md px-4 py-2 text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

function ConfirmModal({ title, body, confirmLabel, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-[#0F172A]">{title}</h3>
        <p className="text-xs text-[#475569]">{body}</p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-full border border-slate-200 text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 px-4 rounded-full bg-[#DC2626] text-white text-xs font-semibold"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function UserFormModal({ user, onClose, onSave }) {
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    gender: user?.gender || "Male",
    address: user?.address || "",
    upiId: user?.upiId || "",
    averageRating: user?.averageRating ?? 5.0,
    adminNotes: user?.adminNotes || "",
  });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave(form);
        }}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{user ? "Edit User" : "Add User"}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        <div className="grid grid-cols-2 gap-2">
          <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="h-10 px-3 rounded-xl border border-slate-200 text-xs">
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <input type="number" step="0.1" min="1" max="5" value={form.averageRating} onChange={(e) => setForm({ ...form, averageRating: e.target.value })} placeholder="Rating" className="h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        </div>
        <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Hostel / Location" className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        <input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} placeholder="UPI ID" className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        <input value={form.adminNotes} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} placeholder="Admin notes" className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        <button type="submit" className="w-full h-10 rounded-full bg-[#1A73E8] text-white text-xs font-semibold">
          {user ? "Save Changes" : "Create User"}
        </button>
      </form>
    </div>
  );
}

function RatingFormModal({ rating, users, onClose, onSave }) {
  const [form, setForm] = useState({
    fromUserId: rating?.fromUserId || rating?.reviewerId || users[0]?.id || "",
    toUserId: rating?.toUserId || rating?.reviewedUserId || users[1]?.id || "",
    stars: rating?.stars || 5,
    reason: rating?.reason || "",
    groupId: rating?.groupId || "admin_manual",
  });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave(form);
        }}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{rating ? "Edit Rating" : "Add Rating"}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        {!rating && (
          <div className="grid grid-cols-2 gap-2">
            <select value={form.fromUserId} onChange={(e) => setForm({ ...form, fromUserId: e.target.value })} className="h-10 px-2 rounded-xl border border-slate-200 text-xs">
              {users.map((u) => <option key={u.id} value={u.id}>From: {u.name || u.id}</option>)}
            </select>
            <select value={form.toUserId} onChange={(e) => setForm({ ...form, toUserId: e.target.value })} className="h-10 px-2 rounded-xl border border-slate-200 text-xs">
              {users.map((u) => <option key={u.id} value={u.id}>To: {u.name || u.id}</option>)}
            </select>
          </div>
        )}
        <select value={form.stars} onChange={(e) => setForm({ ...form, stars: Number(e.target.value) })} className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs">
          {[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} Stars</option>)}
        </select>
        <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason / note" className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        <button type="submit" className="w-full h-10 rounded-full bg-[#1A73E8] text-white text-xs font-semibold">
          Save Rating
        </button>
      </form>
    </div>
  );
}

function OrderFormModal({ order, onClose, onSave }) {
  const [form, setForm] = useState({
    creatorName: order?.creatorName || "Host",
    creatorAddress: order?.creatorAddress || "",
    platform: order?.platform || "blinkit",
    myAmount: order?.myAmount || 50,
    currentCart: order?.acceptedCartValue ?? order?.currentCart ?? order?.myAmount ?? 50,
    targetCart: order?.targetCart || 199,
    maxCap: order?.maxCap ?? "",
    status: order?.status || "open",
    note: order?.note || "",
  });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave(form);
        }}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{order ? "Edit Order" : "Add Order"}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        {!order && (
          <div className="grid grid-cols-2 gap-2">
            <input value={form.creatorName} onChange={(e) => setForm({ ...form, creatorName: e.target.value })} placeholder="Host Name" className="h-10 px-3 rounded-xl border border-slate-200 text-xs" />
            <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="h-10 px-3 rounded-xl border border-slate-200 text-xs">
              <option value="blinkit">Blinkit</option>
              <option value="instamart">Swiggy Instamart</option>
              <option value="zepto">Zepto</option>
            </select>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2">
          <input type="number" value={form.currentCart} onChange={(e) => setForm({ ...form, currentCart: e.target.value, myAmount: e.target.value })} placeholder="Cart ₹" className="h-10 px-3 rounded-xl border border-slate-200 text-xs" />
          <input type="number" value={form.targetCart} onChange={(e) => setForm({ ...form, targetCart: e.target.value })} placeholder="Target ₹" className="h-10 px-3 rounded-xl border border-slate-200 text-xs" />
          <input type="number" value={form.maxCap} onChange={(e) => setForm({ ...form, maxCap: e.target.value })} placeholder="Max Cap" className="h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        </div>
        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs">
          {["open", "scheduled", "matched", "closed", "cancelled", "expired", "ordered_alone"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Notes" className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        <button type="submit" className="w-full h-10 rounded-full bg-[#1A73E8] text-white text-xs font-semibold">
          {order ? "Save Order" : "Create Order"}
        </button>
      </form>
    </div>
  );
}

function GroupFormModal({ group, onClose, onSave }) {
  const [form, setForm] = useState({
    status: group?.status || "active",
    currentCart: group?.currentCart || 0,
    targetCart: group?.targetCart || 0,
  });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave(form);
        }}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Edit Group</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs">
          {["active", "closed", "completed", "solo_closed", "expired"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" value={form.currentCart} onChange={(e) => setForm({ ...form, currentCart: e.target.value })} placeholder="Cart ₹" className="h-10 px-3 rounded-xl border border-slate-200 text-xs" />
          <input type="number" value={form.targetCart} onChange={(e) => setForm({ ...form, targetCart: e.target.value })} placeholder="Target ₹" className="h-10 px-3 rounded-xl border border-slate-200 text-xs" />
        </div>
        <button type="submit" className="w-full h-10 rounded-full bg-[#1A73E8] text-white text-xs font-semibold">
          Save Group
        </button>
      </form>
    </div>
  );
}
