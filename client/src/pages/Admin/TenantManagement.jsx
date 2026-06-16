import React, { useState, useEffect } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { Search, Plus, Pause, Play, Building2, X, Edit2 } from "lucide-react";
import * as adminService from "../../services/adminService.js";

const BLANK = { name: "", email: "", phone: "", city: "", country: "", registrationNumber: "", adminId: "" };

const statusStyle = {
  active: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  suspended: { text: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
  inactive: { text: "text-foreground-muted", bg: "bg-foreground/5", border: "border-border" },
};

const planStyle = {
  free: { text: "text-foreground-muted", bg: "bg-foreground/5", border: "border-border" },
  basic: { text: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  professional: { text: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20" },
  enterprise: { text: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
};

const TenantManagement = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  const [tenants, setTenants] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [showModal, setShowModal] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);
  const [form, setForm] = useState(BLANK);

  useEffect(() => { fetchTenants(); }, [search, statusFilter, currentPage]);
  useEffect(() => { fetchAdminUsers(); }, []);

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const res = await adminService.getTenants(token, { page: currentPage, limit: 20, search: search || undefined, status: statusFilter || undefined });
      setTenants(res.tenants || []);
      setPagination(res.pagination || {});
    } catch { addToast("Failed to fetch tenants", "error"); }
    finally { setLoading(false); }
  };

  const fetchAdminUsers = async () => {
    try {
      const res = await adminService.getUsers(token, { role: "admin", limit: 100 });
      setAdminUsers(res.users || []);
    } catch { }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingTenant) {
        await adminService.updateTenant(token, editingTenant._id, form);
        addToast("Tenant updated successfully", "success");
      } else {
        await adminService.createTenant(token, form);
        addToast("Tenant created successfully", "success");
      }
      setForm(BLANK); setShowModal(false); setEditingTenant(null); fetchTenants();
    } catch { addToast(`Failed to ${editingTenant ? "update" : "create"} tenant`, "error"); }
  };

  const openCreate = () => {
    setEditingTenant(null);
    setForm(BLANK);
    setShowModal(true);
  };

  const openEdit = (tenant) => {
    setEditingTenant(tenant);
    setForm({
      name: tenant.name || "",
      email: tenant.email || "",
      phone: tenant.phone || "",
      city: tenant.city || "",
      country: tenant.country || "",
      registrationNumber: tenant.registrationNumber || "",
      adminId: tenant.admin?._id || tenant.admin || "",
    });
    setShowModal(true);
  };

  const handleToggle = async (tenant) => {
    try {
      if (tenant.status === "active") {
        await adminService.suspendTenant(token, tenant._id, "Suspended by admin");
        addToast(`${tenant.name} suspended`, "success");
      } else {
        await adminService.activateTenant(token, tenant._id);
        addToast(`${tenant.name} activated`, "success");
      }
      fetchTenants();
    } catch { addToast("Failed to update tenant", "error"); }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Building2 size={12} /> Tenant Management</p>
          <h1 className="text-3xl font-black text-foreground">Organizations & Tenants</h1>
          <p className="text-foreground-muted mt-1 text-sm">Manage company workspaces, subscriptions, and access</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary flex items-center gap-2"><Plus size={15} /> Add Tenant</button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input type="text" placeholder="Search tenants..." value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} className="w-full pl-9 pr-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" />
          </div>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }} className="px-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-5 py-3 text-left data-label">Organization</th>
                <th className="px-5 py-3 text-left data-label">Phone</th>
                <th className="px-5 py-3 text-left data-label">Status</th>
                <th className="px-5 py-3 text-left data-label">Location</th>
                <th className="px-5 py-3 text-center data-label">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {[...Array(5)].map((__, j) => <td key={j} className="px-5 py-4"><div className="h-4 bg-foreground/10 rounded animate-pulse w-3/4" /></td>)}
                  </tr>
                ))
              ) : tenants.length > 0 ? tenants.map(t => {
                const ss = statusStyle[t.status] || statusStyle.inactive;
                return (
                  <tr key={t._id} className="border-b border-border hover:bg-foreground/[0.02] transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                          <Building2 size={13} className="text-primary" />
                        </div>
                        <div>
                          <p className="text-foreground font-semibold">{t.name}</p>
                          <p className="text-foreground-muted text-xs">{t.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-foreground-muted text-xs">{t.phone || "—"}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${ss.text} ${ss.bg} border ${ss.border}`}>{t.status}</span>
                    </td>
                    <td className="px-5 py-4 text-foreground-muted text-xs">{[t.city, t.country].filter(Boolean).join(", ") || "—"}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openEdit(t)} className="p-2 rounded-lg hover:bg-primary/10 transition-colors" title="Edit Tenant">
                          <Edit2 size={14} className="text-primary" />
                        </button>
                        <button
                          onClick={() => handleToggle(t)}
                          className={`p-2 rounded-lg transition-colors ${t.status === "active" ? "hover:bg-rose-500/10" : "hover:bg-emerald-500/10"}`}
                          title={t.status === "active" ? "Suspend" : "Activate"}
                        >
                          {t.status === "active"
                            ? <Pause size={14} className="text-rose-400" />
                            : <Play size={14} className="text-emerald-400" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan="5" className="py-16 text-center text-foreground-muted">No tenants found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-border">
            <p className="text-xs text-foreground-muted">Page {pagination.page} of {pagination.pages} · {pagination.total} total</p>
            <div className="flex gap-2">
              <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="btn btn-secondary btn-sm disabled:opacity-40">Previous</button>
              <button onClick={() => setCurrentPage(Math.min(pagination.pages, currentPage + 1))} disabled={currentPage === pagination.pages} className="btn btn-secondary btn-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}>
          <div className="card p-6 w-full max-w-md animate-fade-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-black text-foreground">{editingTenant ? "Edit Tenant" : "Add New Tenant"}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-foreground/5 transition-colors"><X size={18} className="text-foreground-muted" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              {[["name", "Company Name", "text", true], ["email", "Email", "email", true], ["phone", "Phone", "tel", false], ["city", "City", "text", false], ["country", "Country", "text", false], ["registrationNumber", "Registration Number", "text", false]].map(([k, p, t, r]) => (
                <input key={k} type={t} placeholder={p} required={r} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" />
              ))}
              {adminUsers.length > 0 && (
                <select value={form.adminId} onChange={e => setForm({ ...form, adminId: e.target.value })} className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50">
                  <option value="">Assign Admin (optional)</option>
                  {adminUsers.map(u => <option key={u._id} value={u._id}>{u.name} · {u.email}</option>)}
                </select>
              )}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn btn-primary flex-1">{editingTenant ? "Update Tenant" : "Create Tenant"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TenantManagement;
