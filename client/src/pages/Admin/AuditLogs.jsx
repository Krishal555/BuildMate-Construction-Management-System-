import React, { useState, useEffect } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { Search, FileText, Download } from "lucide-react";
import * as adminService from "../../services/adminService.js";

const ACTION_COLORS = {
  USER_ACTIVATED: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  USER_DEACTIVATED: { text: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
  USER_ROLE_UPDATED: { text: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  ROLE_ASSIGNED: { text: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20" },
};

const getActionStyle = (action) => ACTION_COLORS[action] || { text: "text-foreground-muted", bg: "bg-foreground/5", border: "border-border" };

const AuditLogs = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });

  useEffect(() => { fetchLogs(); }, [search, actionFilter, currentPage]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await adminService.getAuditLogs(token, { page: currentPage, limit: 30, search: search || undefined, action: actionFilter || undefined });
      setLogs(res.logs || []);
      setPagination(res.pagination || {});
    } catch { addToast("Failed to fetch audit logs", "error"); }
    finally { setLoading(false); }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><FileText size={12} /> Audit Logs</p>
          <h1 className="text-3xl font-black text-foreground">System Audit Trail</h1>
          <p className="text-foreground-muted mt-1 text-sm">Full history of all admin actions across the platform</p>
        </div>
        <div className="card px-4 py-2 flex items-center gap-2">
          <FileText size={14} className="text-primary" />
          <span className="text-sm font-bold text-foreground">{pagination.total || 0} records</span>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input type="text" placeholder="Search logs..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} className="w-full pl-9 pr-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" />
          </div>
          <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setCurrentPage(1); }} className="px-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50">
            <option value="">All Actions</option>
            <option value="USER_ACTIVATED">User Activated</option>
            <option value="USER_DEACTIVATED">User Deactivated</option>
            <option value="USER_ROLE_UPDATED">Role Updated</option>
            <option value="ROLE_ASSIGNED">Role Assigned</option>
          </select>
        </div>
      </div>

      {/* Logs */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-5 py-3 text-left data-label">Action</th>
                <th className="px-5 py-3 text-left data-label">Performed By</th>
                <th className="px-5 py-3 text-left data-label">Target</th>
                <th className="px-5 py-3 text-left data-label">IP Address</th>
                <th className="px-5 py-3 text-left data-label">Date & Time</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {[...Array(5)].map((__, j) => <td key={j} className="px-5 py-4"><div className="h-4 bg-foreground/10 rounded animate-pulse w-3/4" /></td>)}
                  </tr>
                ))
              ) : logs.length > 0 ? logs.map(log => {
                const as_ = getActionStyle(log.action);
                return (
                  <tr key={log._id} className="border-b border-border hover:bg-foreground/[0.02] transition-colors">
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${as_.text} ${as_.bg} border ${as_.border}`}>
                        {log.action?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-foreground font-medium">{log.userId?.name || "System"}</td>
                    <td className="px-5 py-4 text-foreground-muted">{log.targetUserId?.name || log.details?.email || "—"}</td>
                    <td className="px-5 py-4 text-foreground-muted font-mono text-xs">{log.ipAddress || "—"}</td>
                    <td className="px-5 py-4 text-foreground-muted text-xs">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                );
              }) : (
                <tr><td colSpan="5" className="py-16 text-center text-foreground-muted">No audit logs found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-border">
            <p className="text-xs text-foreground-muted">Page {pagination.page} of {pagination.pages} · {pagination.total} records</p>
            <div className="flex gap-2">
              <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="btn btn-secondary btn-sm disabled:opacity-40">Previous</button>
              <button onClick={() => setCurrentPage(Math.min(pagination.pages, currentPage + 1))} disabled={currentPage === pagination.pages} className="btn btn-secondary btn-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
