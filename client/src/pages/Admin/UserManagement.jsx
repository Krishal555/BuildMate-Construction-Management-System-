import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { Search, Edit2, CheckCircle, Ban, Users, Shield, X, Trash2 } from "lucide-react";
import * as adminService from "../../services/adminService.js";

const ROLE_OPTIONS = ["client", "project_manager", "engineer", "supplier", "contractor", "admin"];

const ROLE_COLORS = {
  admin: { text: "text-primary", bg: "bg-primary/10", border: "border-primary/20" },
  project_manager: { text: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20" },
  engineer: { text: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  client: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  supplier: { text: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  contractor: { text: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
};

const getRoleStyle = (role) => ROLE_COLORS[role] || { text: "text-foreground-muted", bg: "bg-foreground/5", border: "border-border" };

const UserManagement = () => {
  const { user: currentUser } = useContext(AuthContext);
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [activeFilter, setActiveFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [pendingRole, setPendingRole] = useState("");
  const [saving, setSaving] = useState(false);

  const LIMIT = 20;

  useEffect(() => { fetchUsers(); }, [search, roleFilter, activeFilter, currentPage, activeTab]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const effectiveRole = activeTab === "all" ? roleFilter : activeTab;
      const params = { page: currentPage, limit: LIMIT, search: search || undefined, role: effectiveRole || undefined, isActive: activeFilter || undefined };
      const response = await adminService.getUsers(token, params);
      setUsers(response.users || []);
      setPagination(response.pagination || {});
    } catch (err) {
      addToast("Failed to fetch users", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (u) => {
    if (saving) return;
    try {
      setSaving(true);
      if (u.isActive) {
        await adminService.deactivateUser(token, u._id, "Deactivated by admin");
        addToast(`${u.name} deactivated`, "success");
      } else {
        await adminService.activateUser(token, u._id);
        addToast(`${u.name} activated`, "success");
      }
      fetchUsers();
    } catch {
      addToast("Failed to update user status", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (saving || !window.confirm(`Are you sure you want to delete ${u.name}?`)) return;
    try {
      setSaving(true);
      await adminService.deleteUser(token, u._id);
      addToast(`${u.name} deleted successfully`, "success");
      fetchUsers();
    } catch {
      addToast("Failed to delete user", "error");
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (u) => {
    setSelectedUser(u);
    setPendingRole(u.role);
    setShowModal(true);
  };

  const handleUpdateRole = async () => {
    if (saving) return;
    try {
      setSaving(true);
      await adminService.updateUserRole(token, selectedUser._id, pendingRole);
      addToast("Role updated successfully", "success");
      fetchUsers();
      setShowModal(false);
    } catch {
      addToast("Failed to update role", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Users size={12} /> User Management</p>
          <h1 className="text-3xl font-black text-foreground">All Users</h1>
          <p className="text-foreground-muted mt-1 text-sm">Manage roles, access, and account status for all platform users</p>
        </div>
        <div className="card px-4 py-2 flex items-center gap-2">
          <Users size={14} className="text-primary" />
          <span className="text-sm font-bold text-foreground">{pagination.total || 0} {activeTab !== 'all' ? activeTab + 's' : 'users'}</span>
        </div>
      </div>

      {/* Role Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-foreground/[0.03] border border-border rounded-xl w-fit">
        {["all", "client", "project_manager", "engineer", "supplier", "contractor", "admin"].map(tab => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setCurrentPage(1); setRoleFilter(""); }}
            className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === tab ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-foreground-muted hover:bg-foreground/5 hover:text-foreground"}`}
          >
            {tab.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              className="w-full pl-9 pr-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
            className="px-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50 transition-colors"
          >
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1).replace("_", " ")}</option>)}
          </select>
          <select
            value={activeFilter}
            onChange={(e) => { setActiveFilter(e.target.value); setCurrentPage(1); }}
            className="px-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50 transition-colors"
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-5 py-3 text-left data-label">Name</th>
                <th className="px-5 py-3 text-left data-label">Email</th>
                <th className="px-5 py-3 text-left data-label">Role</th>
                <th className="px-5 py-3 text-left data-label">Status</th>
                <th className="px-5 py-3 text-left data-label">Joined</th>
                <th className="px-5 py-3 text-center data-label">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {[...Array(6)].map((__, j) => (
                      <td key={j} className="px-5 py-4"><div className="h-4 bg-foreground/10 rounded animate-pulse w-3/4" /></td>
                    ))}
                  </tr>
                ))
              ) : users.length > 0 ? (
                users.map((u) => {
                  const rs = getRoleStyle(u.role);
                  return (
                    <tr key={u._id} className="border-b border-border hover:bg-foreground/[0.02] transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                            <span className="text-primary font-black text-xs">{u.name?.charAt(0)?.toUpperCase()}</span>
                          </div>
                          <span className="text-foreground font-semibold">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-foreground-muted">{u.email}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${rs.text} ${rs.bg} border ${rs.border}`}>
                          <Shield size={9} /> {u.role.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1 text-emerald-500 text-xs font-bold"><CheckCircle size={13} /> Active</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-500 text-xs font-bold"><Ban size={13} /> Inactive</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-foreground-muted text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => openEditModal(u)} className="p-2 rounded-lg hover:bg-primary/10 transition-colors" title="Edit Role">
                            <Edit2 size={14} className="text-primary" />
                          </button>
                          <button
                            onClick={() => handleToggleActive(u)}
                            className={`p-2 rounded-lg transition-colors ${u.isActive ? "hover:bg-rose-500/10" : "hover:bg-emerald-500/10"}`}
                            title={u.isActive ? "Deactivate" : "Activate"}
                          >
                            {u.isActive
                              ? <Ban size={14} className="text-rose-500" />
                              : <CheckCircle size={14} className="text-emerald-500" />
                            }
                          </button>
                          <button onClick={() => handleDeleteUser(u)} className="p-2 rounded-lg hover:bg-rose-500/10 transition-colors" title="Delete User">
                            <Trash2 size={14} className="text-rose-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan="6" className="py-16 text-center text-foreground-muted">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-border">
            <p className="text-xs text-foreground-muted">Page {pagination.page} of {pagination.pages} · {pagination.total} total users</p>
            <div className="flex gap-2">
              <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="btn btn-secondary btn-sm disabled:opacity-40">Previous</button>
              <button onClick={() => setCurrentPage(Math.min(pagination.pages, currentPage + 1))} disabled={currentPage === pagination.pages} className="btn btn-secondary btn-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Edit Role Modal */}
      {showModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}>
          <div className="card p-6 w-full max-w-md animate-fade-up">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-black text-foreground">Update User Role</h2>
                <p className="text-xs text-foreground-muted mt-0.5">{selectedUser.name} · {selectedUser.email}</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-foreground/5 transition-colors"><X size={18} className="text-foreground-muted" /></button>
            </div>
            <select
              value={pendingRole}
              onChange={(e) => setPendingRole(e.target.value)}
              className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50 mb-5 transition-colors"
            >
              {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1).replace("_", " ")}</option>)}
            </select>
            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary flex-1" disabled={saving}>Cancel</button>
              <button onClick={handleUpdateRole} className="btn btn-primary flex-1" disabled={saving}>
                {saving ? "Updating..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
