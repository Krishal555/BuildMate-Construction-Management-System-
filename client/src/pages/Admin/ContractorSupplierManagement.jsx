import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { Search, Plus, CheckCircle, Ban, Star, ShoppingCart, X, Edit2, Trash2, FileText, Mail, Phone, MapPin, Building2, Calendar, ShieldAlert, Eye, ExternalLink } from "lucide-react";
import * as adminService from "../../services/adminService.js";

const BLANK = { name: "", email: "", phone: "", category: "", address: "", city: "", country: "", contactPerson: "" };
const CATEGORIES = ["material_supplier", "labour_contractor", "equipment_rental", "transportation", "testing_lab", "consulting", "other"];

const statusStyle = {
  active: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  inactive: { text: "text-foreground-muted", bg: "bg-foreground/5", border: "border-border" },
  blacklisted: { text: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
};

const EntityRow = ({ entity, onEdit, onAction, onViewProfile }) => {
  const ss = statusStyle[entity.status] || statusStyle.inactive;
  return (
    <tr className="border-b border-border hover:bg-foreground/[0.02] transition-colors">
      <td className="px-4 py-4">
        <div
          onClick={() => onViewProfile(entity)}
          className="flex items-center gap-3 cursor-pointer group w-fit"
          title="Click to view registration details & verify"
        >
          <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:bg-primary/25 transition-colors">
            <span className="text-primary font-black text-xs">{entity.name?.charAt(0)?.toUpperCase()}</span>
          </div>
          <div>
            <p className="text-foreground font-semibold text-xs leading-none mb-1 group-hover:text-primary transition-colors">{entity.name}</p>
            <p className="text-foreground-muted text-[10px] truncate max-w-[120px]">{entity.email}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <span className="text-foreground-muted text-[10px] capitalize bg-foreground/5 px-2 py-0.5 rounded-md border border-border">
          {entity.category?.replace(/_/g, " ")}
        </span>
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center justify-center gap-1">
          <button onClick={() => onEdit(entity)} className="p-1.5 rounded-lg hover:bg-primary/10 transition-colors" title="Edit">
            <Edit2 size={12} className="text-primary" />
          </button>
          {!entity.isVerified && entity.status === "active" && (
            <button onClick={() => onAction(entity._id, "verify")} className="p-1.5 rounded-lg hover:bg-emerald-500/10 transition-colors" title="Verify"><CheckCircle size={12} className="text-emerald-400" /></button>
          )}
          {entity.status !== "blacklisted" && (
            <button onClick={() => onAction(entity._id, "blacklist")} className="p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors" title="Blacklist"><Ban size={12} className="text-rose-400" /></button>
          )}
          {entity.status === "blacklisted" && (
            <button onClick={() => onAction(entity._id, "activate")} className="p-1.5 rounded-lg hover:bg-emerald-500/10 transition-colors" title="Activate"><CheckCircle size={12} className="text-emerald-400" /></button>
          )}
          <button onClick={() => onAction(entity._id, "delete")} className="p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors" title="Delete">
            <Trash2 size={12} className="text-rose-400" />
          </button>
        </div>
      </td>
    </tr>
  );
};

const LoadingRow = ({ cols }) => (
  [...Array(3)].map((_, i) => (
    <tr key={i} className="border-b border-border">
      {[...Array(cols)].map((__, j) => <td key={j} className="px-4 py-4"><div className="h-3 bg-foreground/10 rounded animate-pulse w-3/4" /></td>)}
    </tr>
  ))
);

const ContractorSupplierManagement = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [showModal, setShowModal] = useState(false);
  const [editingEntity, setEditingEntity] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);

  // Verification & Profile view states
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [remarks, setRemarks] = useState("");

  useEffect(() => { fetchEntities(); }, [search, categoryFilter, statusFilter, currentPage]);

  const openProfileView = async (entity) => {
    try {
      setProfileLoading(true);
      setShowProfileModal(true);
      setSelectedProfile(null);
      const res = await adminService.getEntityById(token, entity._id);
      if (res.success && res.vendor) {
        setSelectedProfile(res.vendor);
      } else {
        addToast("Failed to fetch profile details", "error");
        setShowProfileModal(false);
      }
    } catch (err) {
      addToast("Error fetching profile details", "error");
      setShowProfileModal(false);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleVerifyStatusChange = async (status) => {
    if (saving || !selectedProfile) return;
    try {
      setSaving(true);
      if (selectedProfile.verification && selectedProfile.verification._id) {
        const vStatus = status === "approve" ? "Verified" : "Rejected";
        await adminService.updateVerificationStatus(token, selectedProfile.verification._id, vStatus, remarks);
        addToast(`Vendor verification status updated to: ${vStatus}`, "success");
      } else {
        if (status === "approve") {
          await adminService.verifyEntity(token, selectedProfile._id);
          addToast("Vendor verified successfully", "success");
        } else {
          await adminService.deactivateEntity(token, selectedProfile._id);
          addToast("Vendor application denied & deactivated", "info");
        }
      }
      setRemarks("");
      setShowProfileModal(false);
      setSelectedProfile(null);
      fetchEntities();
    } catch (err) {
      addToast(err?.message || `Failed to update status`, "error");
    } finally {
      setSaving(false);
    }
  };

  const fetchEntities = async () => {
    try {
      setLoading(true);
      const res = await adminService.getSuppliersAndContractors(token, { page: currentPage, limit: 20, search: search || undefined, category: categoryFilter || undefined, status: statusFilter || undefined });
      setVendors(res.vendors || []);
      setPagination(res.pagination || {});
    } catch { addToast("Failed to fetch entities", "error"); }
    finally { setLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingEntity || saving) return;
    try {
      setSaving(true);
      await adminService.updateEntity(token, editingEntity._id, form);
      addToast("Entity updated successfully", "success");
      setForm(BLANK); setShowModal(false); setEditingEntity(null); fetchEntities();
    } catch { addToast("Failed to update entity", "error"); }
    finally { setSaving(false); }
  };

  const openEdit = (entity) => {
    setEditingEntity(entity);
    setForm({
      name: entity.name || "",
      email: entity.email || "",
      phone: entity.phone || "",
      category: entity.category || "",
      address: entity.address || "",
      city: entity.city || "",
      country: entity.country || "",
      contactPerson: entity.contactPerson || "",
    });
    setShowModal(true);
  };

  const handleAction = async (id, action) => {
    if (saving) return;
    try {
      setSaving(true);
      if (action === "verify") await adminService.verifyEntity(token, id);
      else if (action === "blacklist") await adminService.deactivateEntity(token, id);
      else if (action === "activate") await adminService.activateEntity(token, id);
      else if (action === "delete") {
        if (!window.confirm("Are you sure you want to delete this entity?")) return;
        await adminService.deleteEntity(token, id);
      }
      addToast(`Action successful: ${action}`, "success");
      fetchEntities();
    } catch { addToast(`Failed to ${action} entity`, "error"); }
    finally { setSaving(false); }
  };

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><ShoppingCart size={12} /> Marketplace Management</p>
          <h1 className="text-3xl font-black text-foreground">Contractors & Suppliers</h1>
          <p className="text-foreground-muted mt-1 text-sm">Manage, verify, and monitor all platform partners and service providers</p>
        </div>
      </div>

      {/* Global Filters */}
      <div className="card p-4">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input type="text" placeholder="Search partners..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} className="w-full pl-9 pr-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" />
          </div>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }} className="px-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50 w-48">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Suppliers Card */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-border bg-foreground/[0.01] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart size={16} className="text-primary" />
              <h3 className="font-black text-sm uppercase tracking-wider">Suppliers</h3>
            </div>
            <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
              {vendors.filter(v => v.category?.includes('supplier') || ['equipment_rental', 'transportation', 'other'].includes(v.category)).length} Total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-foreground/[0.01]">
                <tr className="border-b border-border">
                  <th className="px-4 py-3 text-left data-label">Supplier</th>
                  <th className="px-4 py-3 text-left data-label">Category</th>
                  <th className="px-4 py-3 text-center data-label">Actions</th>
                </tr>
              </thead>
              <tbody>
                {vendors.filter(v => v.category?.includes('supplier') || ['equipment_rental', 'transportation', 'other'].includes(v.category)).map(v => (
                  <EntityRow key={v._id} entity={v} onEdit={openEdit} onAction={handleAction} onViewProfile={openProfileView} />
                ))}
                {loading && <LoadingRow cols={3} />}
                {!loading && vendors.filter(v => v.category?.includes('supplier') || ['equipment_rental', 'transportation', 'other'].includes(v.category)).length === 0 && (
                  <tr><td colSpan="3" className="py-10 text-center text-foreground-muted text-xs">No suppliers found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Contractors Card */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-border bg-foreground/[0.01] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle size={16} className="text-violet-400" />
              <h3 className="font-black text-sm uppercase tracking-wider">Contractors</h3>
            </div>
            <span className="text-[10px] font-bold bg-violet-500/10 text-violet-400 px-2 py-0.5 rounded-full">
              {vendors.filter(v => v.category?.includes('contractor') || ['testing_lab', 'consulting'].includes(v.category)).length} Total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-foreground/[0.01]">
                <tr className="border-b border-border">
                  <th className="px-4 py-3 text-left data-label">Contractor</th>
                  <th className="px-4 py-3 text-left data-label">Category</th>
                  <th className="px-4 py-3 text-center data-label">Actions</th>
                </tr>
              </thead>
              <tbody>
                {vendors.filter(v => v.category?.includes('contractor') || ['testing_lab', 'consulting'].includes(v.category)).map(v => (
                  <EntityRow key={v._id} entity={v} onEdit={openEdit} onAction={handleAction} onViewProfile={openProfileView} />
                ))}
                {loading && <LoadingRow cols={3} />}
                {!loading && vendors.filter(v => v.category?.includes('contractor') || ['testing_lab', 'consulting'].includes(v.category)).length === 0 && (
                  <tr><td colSpan="3" className="py-10 text-center text-foreground-muted text-xs">No contractors found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* Pagination (Global) */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between px-5 py-4 border-t border-border card">
          <p className="text-xs text-foreground-muted">Page {pagination.page} of {pagination.pages}</p>
          <div className="flex gap-2">
            <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="btn btn-secondary btn-sm disabled:opacity-40">Previous</button>
            <button onClick={() => setCurrentPage(Math.min(pagination.pages, currentPage + 1))} disabled={currentPage === pagination.pages} className="btn btn-secondary btn-sm disabled:opacity-40">Next</button>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}>
          <div className="card p-6 w-full max-w-md animate-fade-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-black text-foreground">Edit Partner Details</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-foreground/5 transition-colors"><X size={18} className="text-foreground-muted" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-4">
                <p className="text-[10px] font-black text-primary uppercase tracking-widest border-b border-primary/10 pb-1">Basic Identity</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="data-label mb-1 block">Full Name / Company Name</label>
                    <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Name" />
                  </div>
                  <div>
                    <label className="data-label mb-1 block">Email Address</label>
                    <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input-field" placeholder="Email" />
                  </div>
                  <div>
                    <label className="data-label mb-1 block">Phone Number</label>
                    <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="input-field" placeholder="Phone" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest border-b border-emerald-500/10 pb-1">Professional Details</p>
                <div className="space-y-3">
                  <div>
                    <label className="data-label mb-1 block">Service Category</label>
                    <select required value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-field">
                      <option value="">Select Category</option>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="data-label mb-1 block">Contact Person</label>
                    <input type="text" value={form.contactPerson} onChange={e => setForm({ ...form, contactPerson: e.target.value })} className="input-field" placeholder="Point of Contact" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="data-label mb-1 block">Address</label>
                      <input type="text" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="input-field" placeholder="Street Address" />
                    </div>
                    <div>
                      <label className="data-label mb-1 block">City</label>
                      <input type="text" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="input-field" placeholder="City" />
                    </div>
                    <div>
                      <label className="data-label mb-1 block">Country</label>
                      <input type="text" value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className="input-field" placeholder="Country" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-6 border-t border-border mt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary flex-1" disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary flex-1" disabled={saving}>
                  {saving ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Detail & Verification Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" style={{ zIndex: 100 }}>
          <div className="card p-6 w-full max-w-2xl animate-fade-up max-h-[90vh] overflow-y-auto border border-border shadow-2xl relative">

            {/* Header */}
            <div className="flex items-center justify-between border-b border-border pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                  <span className="text-primary font-black text-lg">
                    {selectedProfile ? selectedProfile.name?.charAt(0)?.toUpperCase() : "?"}
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-black text-foreground">
                    {selectedProfile ? selectedProfile.name : "Loading Details..."}
                  </h2>
                  <p className="text-xs text-foreground-muted flex items-center gap-2 mt-0.5">
                    <span className="px-1.5 py-0.5 bg-primary/10 text-primary rounded-md font-bold uppercase tracking-wider text-[10px]">
                      {selectedProfile?.category || "Partner"}
                    </span>
                    {selectedProfile?.company && (
                      <span className="flex items-center gap-1">
                        <Building2 size={10} /> {selectedProfile.company}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setShowProfileModal(false); setSelectedProfile(null); }}
                className="p-2 rounded-xl hover:bg-foreground/5 transition-colors"
              >
                <X size={18} className="text-foreground-muted" />
              </button>
            </div>

            {profileLoading ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-3">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-foreground-muted">Retrieving registration dossier...</p>
              </div>
            ) : selectedProfile ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left: General Information */}
                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] border-b border-primary/10 pb-1 mb-3">
                        Contact Dossier
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start gap-2.5">
                          <Mail size={14} className="text-foreground-muted mt-0.5 shrink-0" />
                          <div>
                            <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none">Email Address</p>
                            <a href={`mailto:${selectedProfile.email}`} className="text-xs font-semibold text-foreground hover:underline break-all">
                              {selectedProfile.email}
                            </a>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Phone size={14} className="text-foreground-muted mt-0.5 shrink-0" />
                          <div>
                            <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none">Phone Number</p>
                            <p className="text-xs font-semibold text-foreground">
                              {selectedProfile.phoneNumber || selectedProfile.phone || "Not Provided"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <MapPin size={14} className="text-foreground-muted mt-0.5 shrink-0" />
                          <div>
                            <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none">Registered Address</p>
                            <p className="text-xs font-semibold text-foreground leading-snug">
                              {[selectedProfile.address, selectedProfile.city, selectedProfile.country]
                                .filter(Boolean)
                                .join(", ") || "No Address Provided"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Calendar size={14} className="text-foreground-muted mt-0.5 shrink-0" />
                          <div>
                            <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none">Date Registered</p>
                            <p className="text-xs font-semibold text-foreground">
                              {new Date(selectedProfile.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Registration Credentials */}
                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em] border-b border-emerald-500/10 pb-1 mb-3">
                        Tax & ID credentials
                      </p>
                      <div className="space-y-4">
                        <div>
                          <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none mb-1">PAN Number / Digital ID</p>
                          <span className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-lg text-xs font-black uppercase tracking-wider">
                            {selectedProfile.licenseNumber || selectedProfile.verification?.panNumber || "N/A"}
                          </span>
                        </div>
                        <div>
                          <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none mb-1.5">Professional Certification</p>
                          <div className="aspect-video bg-foreground/[0.03] border border-dashed border-border rounded-xl flex items-center justify-center relative group overflow-hidden">
                            {selectedProfile.certificationPhoto || selectedProfile.verification?.documents?.registrationCertUrl ? (
                              <>
                                <img
                                  src={selectedProfile.certificationPhoto || selectedProfile.verification?.documents?.registrationCertUrl}
                                  alt="Certification Photo"
                                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                />
                                <a
                                  href={selectedProfile.certificationPhoto || selectedProfile.verification?.documents?.registrationCertUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white font-black text-xs uppercase tracking-widest cursor-pointer"
                                >
                                  <ExternalLink size={14} /> Open Document
                                </a>
                              </>
                            ) : (
                              <div className="text-center p-4">
                                <FileText size={24} className="mx-auto text-foreground-muted opacity-30 mb-1" />
                                <p className="text-[10px] text-foreground-muted font-bold uppercase leading-none">No Uploaded Certificate</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Compliance Verification Actions */}
                <div className="pt-5 border-t border-border mt-4">
                  {/* Status Banner */}
                  <div className="flex items-center justify-between bg-foreground/[0.02] border border-border p-3.5 rounded-2xl mb-4">
                    <div>
                      <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none mb-0.5">Verification Status</p>
                      <p className="text-xs font-black uppercase tracking-widest text-foreground">
                        {selectedProfile.isVerified ? "Verified ✅" : selectedProfile.verification?.verificationStatus || "Pending Verification ⏳"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none mb-0.5 text-right">Account Status</p>
                      <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${selectedProfile.status === "active" ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20" : "text-rose-400 bg-rose-500/10 border border-rose-500/20"
                        }`}>
                        {selectedProfile.status}
                      </span>
                    </div>
                  </div>

                  {(!selectedProfile.isVerified && (!selectedProfile.verification || selectedProfile.verification.verificationStatus === "Pending")) ? (
                    <div className="space-y-4">
                      <div>
                        <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1.5 block">
                          Review Remarks / Rejection Note
                        </label>
                        <textarea
                          value={remarks}
                          onChange={e => setRemarks(e.target.value)}
                          placeholder="Provide details for verification decision (required for rejection)..."
                          className="w-full p-3 bg-foreground/[0.02] border border-border rounded-xl text-sm min-h-[80px] focus:outline-none focus:border-primary/30"
                        />
                      </div>
                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          onClick={() => { setShowProfileModal(false); setSelectedProfile(null); }}
                          className="btn btn-secondary px-5"
                          disabled={saving}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleVerifyStatusChange("deny")}
                          disabled={saving}
                          className="px-5 py-2.5 rounded-xl border border-rose-500/30 text-rose-500 font-bold text-xs uppercase tracking-widest hover:bg-rose-500/5 transition-all disabled:opacity-50"
                        >
                          {saving ? "Processing..." : "Deny Application"}
                        </button>
                        <button
                          onClick={() => handleVerifyStatusChange("approve")}
                          disabled={saving}
                          className="px-6 py-2.5 rounded-xl bg-emerald-500 text-white font-bold text-xs uppercase tracking-widest shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition-all disabled:opacity-50"
                        >
                          {saving ? "Processing..." : "Approve & Verify"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedProfile.verification?.adminRemarks && (
                        <div className="bg-foreground/[0.01] border border-border p-3 rounded-xl">
                          <p className="text-[9px] text-foreground-muted font-bold uppercase leading-none mb-1">Review Remarks</p>
                          <p className="text-xs text-foreground italic">"{selectedProfile.verification.adminRemarks}"</p>
                        </div>
                      )}
                      <div className="flex justify-end pt-2">
                        <button
                          onClick={() => { setShowProfileModal(false); setSelectedProfile(null); }}
                          className="btn btn-secondary px-6"
                        >
                          Close Profile
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-foreground-muted">
                <ShieldAlert size={36} className="mx-auto opacity-30 mb-2" />
                <p className="text-xs font-bold uppercase">Profile data unavailable</p>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
};

export default ContractorSupplierManagement;
