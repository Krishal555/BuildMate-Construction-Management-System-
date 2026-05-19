import React, { useState, useEffect } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { useSocket } from "../../context/SocketContext";
import { Bell, CheckCircle, Trash2, Archive } from "lucide-react";
import * as adminService from "../../services/adminService.js";

const TYPE_COLORS = {
  info: { text: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  warning: { text: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  success: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  error: { text: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
};
const getTypeStyle = (type) => TYPE_COLORS[type] || TYPE_COLORS.info;

const NotificationCenter = () => {
  const { addToast } = useToast();
  const socket = useSocket();
  const token = localStorage.getItem("token");

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });

  useEffect(() => { fetchNotifications(); }, [filter, currentPage]);

  useEffect(() => {
    if (socket) {
      const handleRealtime = () => fetchNotifications();
      socket.on("notification", handleRealtime);
      return () => socket.off("notification", handleRealtime);
    }
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await adminService.getAdminNotifications(token, { page: currentPage, limit: 20, status: filter !== "all" ? filter : undefined });
      setNotifications(res.notifications || []);
      setPagination(res.pagination || {});
    } catch { addToast("Failed to fetch notifications", "error"); }
    finally { setLoading(false); }
  };

  const handleAction = async (id, action) => {
    try {
      if (action === "read") await adminService.markNotificationRead(token, id);
      else if (action === "archive") await adminService.archiveNotification(token, id);
      else if (action === "delete") await adminService.deleteNotification(token, id);
      addToast(`Notification ${action}d`, "success");
      fetchNotifications();
    } catch { addToast(`Failed to ${action} notification`, "error"); }
  };

  const FILTERS = ["all", "unread", "read", "archived"];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Bell size={12} /> Notification Center</p>
          <h1 className="text-3xl font-black text-foreground">System Notifications</h1>
          <p className="text-foreground-muted mt-1 text-sm">Monitor and manage all platform notifications</p>
        </div>
        <div className="card px-4 py-2 flex items-center gap-2">
          <Bell size={14} className="text-primary" />
          <span className="text-sm font-bold text-foreground">{pagination.total || 0} total</span>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {FILTERS.map(f => (
          <button key={f} onClick={() => { setFilter(f); setCurrentPage(1); }}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wide transition-all ${filter === f ? "bg-primary text-white shadow-lg shadow-primary/20" : "bg-foreground/[0.03] border border-border text-foreground-muted hover:border-primary/30"}`}>
            {f}
          </button>
        ))}
      </div>

      {/* Notifications list */}
      <div className="space-y-3">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-foreground/10 rounded w-2/3 mb-2" />
              <div className="h-3 bg-foreground/10 rounded w-1/3" />
            </div>
          ))
        ) : notifications.length > 0 ? notifications.map(n => {
          const ts = getTypeStyle(n.type);
          return (
            <div key={n._id} className={`card p-5 flex items-start justify-between gap-4 ${!n.isRead ? "border-primary/20" : ""}`}>
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${!n.isRead ? "bg-primary" : "bg-foreground/20"}`} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide ${ts.text} ${ts.bg} border ${ts.border}`}>{n.type}</span>
                    {!n.isRead && <span className="text-[10px] font-black text-primary uppercase tracking-wide">New</span>}
                  </div>
                  <p className="text-foreground font-semibold text-sm">{n.title}</p>
                  <p className="text-foreground-muted text-xs mt-0.5 truncate">{n.message}</p>
                  <p className="text-foreground-muted text-[10px] mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!n.isRead && (
                  <button onClick={() => handleAction(n._id, "read")} className="p-2 rounded-lg hover:bg-emerald-500/10 transition-colors" title="Mark read">
                    <CheckCircle size={14} className="text-emerald-400" />
                  </button>
                )}
                <button onClick={() => handleAction(n._id, "archive")} className="p-2 rounded-lg hover:bg-foreground/5 transition-colors" title="Archive">
                  <Archive size={14} className="text-foreground-muted" />
                </button>
                <button onClick={() => handleAction(n._id, "delete")} className="p-2 rounded-lg hover:bg-rose-500/10 transition-colors" title="Delete">
                  <Trash2 size={14} className="text-rose-400" />
                </button>
              </div>
            </div>
          );
        }) : (
          <div className="card p-16 text-center text-foreground-muted">No notifications found</div>
        )}
      </div>

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-foreground-muted">Page {pagination.page} of {pagination.pages}</p>
          <div className="flex gap-2">
            <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="btn btn-secondary btn-sm disabled:opacity-40">Previous</button>
            <button onClick={() => setCurrentPage(Math.min(pagination.pages, currentPage + 1))} disabled={currentPage === pagination.pages} className="btn btn-secondary btn-sm disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
