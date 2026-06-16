import React, { useState, useEffect } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { Shield, Plus, Edit2, Trash2, Search, Lock, X } from "lucide-react";
import * as adminService from "../../services/adminService.js";

const BLANK_ROLE = { name: "", displayName: "", description: "", permissions: [] };

const RoleManagement = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form, setForm] = useState(BLANK_ROLE);
  const [search, setSearch] = useState("");

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [rolesData, permsData] = await Promise.all([
        adminService.getRoles(token),
        adminService.getPermissions(token),
      ]);
      setRoles(rolesData.roles || []);
      setPermissions(permsData.permissions || []);
    } catch { addToast("Failed to load roles", "error"); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setEditingRole(null); setForm(BLANK_ROLE); setShowModal(true); };
  const openEdit = (role) => { setEditingRole(role); setForm({ name: role.name, displayName: role.displayName, description: role.description, permissions: role.permissions?.map(p => p._id || p) || [] }); setShowModal(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingRole) {
        await adminService.updateRole(token, editingRole._id, form);
        addToast("Role updated", "success");
      } else {
        await adminService.createRole(token, form);
        addToast("Role created", "success");
      }
      setShowModal(false);
      fetchAll();
    } catch { addToast("Failed to save role", "error"); }
  };

  const handleDelete = async (roleId) => {
    if (!window.confirm("Delete this role?")) return;
    try {
      await adminService.deleteRole(token, roleId);
      addToast("Role deleted", "success");
      fetchAll();
    } catch { addToast("Failed to delete role", "error"); }
  };

  const togglePermission = (permId) => {
    setForm(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permId) ? prev.permissions.filter(p => p !== permId) : [...prev.permissions, permId],
    }));
  };

  const filtered = roles.filter(r => r.displayName?.toLowerCase().includes(search.toLowerCase()) || r.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Shield size={12} /> Role Management</p>
          <h1 className="text-3xl font-black text-foreground">Roles & Permissions</h1>
          <p className="text-foreground-muted mt-1 text-sm">Define and manage role-based access control (RBAC)</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary flex items-center gap-2"><Plus size={15} /> Create Role</button>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input type="text" placeholder="Search roles..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" />
        </div>
      </div>

      {/* Roles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="card p-5 animate-pulse"><div className="h-5 bg-foreground/10 rounded w-2/3 mb-3" /><div className="h-3 bg-foreground/10 rounded w-full mb-2" /><div className="h-3 bg-foreground/10 rounded w-3/4" /></div>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(role => (
            <div key={role._id} className="card p-5 hover:-translate-y-0.5 hover:shadow-modal transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <Lock size={13} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-foreground font-black text-sm">{role.displayName}</p>
                    <p className="text-foreground-muted text-xs font-mono">{role.name}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(role)} className="p-1.5 rounded-lg hover:bg-primary/10 transition-colors"><Edit2 size={13} className="text-primary" /></button>
                  <button onClick={() => handleDelete(role._id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors"><Trash2 size={13} className="text-rose-400" /></button>
                </div>
              </div>
              <p className="text-foreground-muted text-xs mb-3 leading-relaxed">{role.description || "No description"}</p>
              <div className="flex flex-wrap gap-1.5">
                {(role.permissions || []).slice(0, 4).map(p => (
                  <span key={p._id || p} className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[9px] font-bold uppercase tracking-wide">{p.name || p}</span>
                ))}
                {(role.permissions || []).length > 4 && <span className="px-2 py-0.5 rounded-full bg-foreground/5 border border-border text-foreground-muted text-[9px] font-bold">+{role.permissions.length - 4} more</span>}
                {!(role.permissions?.length) && <span className="text-foreground-muted text-xs">No permissions assigned</span>}
              </div>
            </div>
          ))}
          {filtered.length === 0 && !loading && (
            <div className="col-span-full py-16 text-center text-foreground-muted">No roles found</div>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}>
          <div className="card p-6 w-full max-w-lg animate-fade-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-black text-foreground">{editingRole ? "Edit Role" : "Create Role"}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-foreground/5 transition-colors"><X size={18} className="text-foreground-muted" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <input type="text" placeholder="Role Name (e.g. project_lead)" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" />
              <input type="text" placeholder="Display Name (e.g. Project Lead)" required value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })} className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" />
              <textarea placeholder="Description" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors resize-none" />

              {permissions.length > 0 && (
                <div>
                  <p className="data-label mb-2">Permissions</p>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {permissions.map(perm => (
                      <label key={perm._id} className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-foreground/5 transition-colors">
                        <input type="checkbox" checked={form.permissions.includes(perm._id)} onChange={() => togglePermission(perm._id)} className="rounded" />
                        <span className="text-xs text-foreground">{perm.displayName || perm.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn btn-primary flex-1">{editingRole ? "Update" : "Create"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoleManagement;
