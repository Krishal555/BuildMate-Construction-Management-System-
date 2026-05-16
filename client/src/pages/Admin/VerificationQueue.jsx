import React, { useState, useEffect, useCallback } from 'react';
import { Search, ShieldCheck, Clock, XCircle, FileText, CheckCircle, ExternalLink } from 'lucide-react';
import * as adminService from '../../services/adminService.js';
import { useToast } from '../../context/ToastContext.jsx';

const STATUS_TABS = ['All', 'Pending', 'Verified', 'Rejected'];

const STATUS_CONFIG = {
  Pending:  { pill: 'bg-amber-500/10 text-amber-500 border-amber-500/20',  dot: 'bg-amber-500' },
  Verified: { pill: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', dot: 'bg-emerald-500' },
  Rejected: { pill: 'bg-rose-500/10 text-rose-500 border-rose-500/20',   dot: 'bg-rose-500' },
};

const VerificationQueue = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem('token');
  
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [tab, setTab] = useState('All');
  const [roleFilter, setRoleFilter] = useState(''); // Empty means All Roles
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');

  const fetchVerifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getVerificationQueue(token, roleFilter);
      if (res.success) {
        setVerifications(res.data || []);
      }
    } catch (err) {
      addToast('Failed to load verifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, roleFilter, addToast]);

  useEffect(() => { fetchVerifications(); }, [fetchVerifications]);

  const handleUpdateStatus = async (id, status) => {
    setSubmitting(true);
    try {
      const res = await adminService.updateVerificationStatus(token, id, status, remarks);
      if (res.success) {
        addToast(status === 'Verified' ? "Approved successfully" : "Rejected successfully", status === 'Verified' ? 'success' : 'info');
        setRemarks('');
        setSelected(null);
        fetchVerifications();
      }
    } catch {
      addToast('Action failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = verifications.filter(v => {
    const tabOk = tab === 'All' || v.verificationStatus === tab;
    const searchOk = !search ||
      v.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      v.userId?.name?.toLowerCase().includes(search.toLowerCase());
    return tabOk && searchOk;
  });

  const counts = {
    Pending:  verifications.filter(v => v.verificationStatus === 'Pending').length,
    Verified: verifications.filter(v => v.verificationStatus === 'Verified').length,
    Rejected: verifications.filter(v => v.verificationStatus === 'Rejected').length,
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-primary text-[10px] font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><ShieldCheck size={12} /> Compliance Control</p>
          <h1 className="text-3xl font-black text-foreground">Verification Queue</h1>
          <p className="text-foreground-muted mt-1 text-sm">Review credentials and manage marketplace verification status.</p>
        </div>

        <div className="flex p-1 bg-foreground/[0.03] border border-border rounded-xl overflow-x-auto">
          {[
            { label: 'All', value: '' },
            { label: 'Professionals', value: 'engineer' },
            { label: 'Suppliers', value: 'supplier' },
            { label: 'Contractors', value: 'contractor' }
          ].map(t => (
            <button
              key={t.value}
              onClick={() => { setRoleFilter(t.value); setSelected(null); setSearch(''); }}
              className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${roleFilter === t.value ? 'bg-primary text-white shadow-lg' : 'text-foreground-muted hover:text-foreground'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: List */}
        <div className="lg:col-span-4 card flex flex-col h-[700px] overflow-hidden">
          <div className="p-4 border-b border-border space-y-4">
            <div className="flex gap-1">
              {STATUS_TABS.map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${tab === t ? 'bg-foreground/10 text-foreground' : 'text-foreground-muted hover:bg-foreground/5'}`}
                >
                  {t} ({t === 'All' ? verifications.length : counts[t] || 0})
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
              <input 
                type="text" 
                placeholder="Search candidates..." 
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-sm focus:outline-none focus:border-primary/50"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
            {loading ? (
              [...Array(6)].map((_, i) => <div key={i} className="h-20 bg-foreground/5 rounded-xl animate-pulse" />)
            ) : filtered.length > 0 ? filtered.map(v => (
              <div
                key={v._id}
                onClick={() => { setSelected(v); setRemarks(''); }}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${selected?._id === v._id ? 'border-primary bg-primary/5 shadow-inner' : 'border-border hover:border-primary/30 hover:bg-foreground/[0.01]'}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-sm text-foreground truncate">{v.companyName || v.name}</h3>
                  <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wide border ${STATUS_CONFIG[v.verificationStatus]?.pill}`}>
                    {v.verificationStatus}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-foreground-muted truncate">{v.userId?.email}</p>
                  <p className="text-[10px] text-foreground-muted">{new Date(v.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center h-full text-foreground-muted opacity-40">
                <FileText size={40} className="mb-2" />
                <p className="text-sm font-bold">No entries found</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Details */}
        <div className="lg:col-span-8 card flex flex-col h-[700px] overflow-hidden">
          {selected ? (
            <>
              <div className="p-6 border-b border-border bg-foreground/[0.01] flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-black text-foreground">{selected.companyName || selected.name}</h2>
                  <p className="text-xs text-foreground-muted flex items-center gap-2 mt-1">
                    <span className="px-1.5 py-0.5 bg-primary/10 text-primary rounded font-bold uppercase tracking-wider">{selected.userId?.role}</span>
                    {selected.panNumber && `· PAN: ${selected.panNumber}`}
                  </p>
                </div>
                {selected.verificationStatus === 'Verified' && <div className="flex items-center gap-1.5 text-emerald-500 font-black text-xs uppercase tracking-widest"><CheckCircle size={14} /> Verified</div>}
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <section className="space-y-4">
                    <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] border-b border-border pb-2">Information</p>
                    <div className="space-y-3">
                      {[
                        { label: "Applicant Name", value: selected.userId?.name },
                        { label: "Contact Email", value: selected.userId?.email || selected.email },
                        { label: "Role/Specialty", value: selected.specialty || selected.type || selected.userId?.role },
                        { label: "Registration Date", value: new Date(selected.createdAt).toLocaleString() }
                      ].map(i => (
                        <div key={i.label}>
                          <p className="text-[10px] text-foreground-muted font-bold uppercase">{i.label}</p>
                          <p className="text-sm font-semibold text-foreground">{i.value || '—'}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] border-b border-border pb-2">Documentation</p>
                    <div className="aspect-video bg-foreground/[0.03] border border-dashed border-border rounded-2xl flex items-center justify-center relative group overflow-hidden">
                      {selected.documents?.registrationCertUrl ? (
                        <img src={selected.documents.registrationCertUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      ) : (
                        <div className="text-center">
                          <FileText size={30} className="mx-auto text-foreground-muted opacity-30 mb-2" />
                          <p className="text-[10px] text-foreground-muted font-bold uppercase">No Document Preview</p>
                        </div>
                      )}
                      <button className="absolute inset-0 bg-primary/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-black text-xs uppercase tracking-widest">
                        <ExternalLink size={14} /> View Original
                      </button>
                    </div>
                  </section>
                </div>

                {selected.verificationStatus === 'Pending' && (
                  <div className="space-y-4 pt-6 border-t border-border">
                    <div>
                      <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-2 block">Admin Review Remarks</label>
                      <textarea 
                        value={remarks}
                        onChange={e => setRemarks(e.target.value)}
                        placeholder="Add internal notes or rejection reason..."
                        className="w-full p-4 bg-foreground/[0.02] border border-border rounded-2xl text-sm min-h-[100px] focus:outline-none focus:border-primary/30"
                      />
                    </div>
                    <div className="flex justify-end gap-3">
                      <button 
                        onClick={() => handleUpdateStatus(selected._id, 'Rejected')}
                        disabled={submitting}
                        className="px-6 py-3 rounded-xl border border-rose-500/30 text-rose-500 font-black text-xs uppercase tracking-widest hover:bg-rose-500/5 transition-all disabled:opacity-50"
                      >
                        {submitting ? '...' : 'Reject Application'}
                      </button>
                      <button 
                        onClick={() => handleUpdateStatus(selected._id, 'Verified')}
                        disabled={submitting}
                        className="px-8 py-3 rounded-xl bg-primary text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                      >
                        {submitting ? 'Processing...' : 'Approve & Verify'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-foreground-muted opacity-40">
              <ShieldCheck size={60} className="mb-4" />
              <p className="text-lg font-black uppercase tracking-widest">Select an entry to review</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerificationQueue;
