import React, { useState, useEffect, useCallback } from 'react';
import {
  FaCheckCircle, FaTimesCircle, FaFilePdf, FaSpinner,
  FaUser, FaEnvelope, FaPhone, FaIdCard, FaClock,
  FaBuilding, FaHardHat, FaShieldAlt
} from 'react-icons/fa';
import { Search, ShieldCheck, Clock, XCircle } from 'lucide-react';
import { useUserProfile } from '../../context/UserProfileContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

/* ─── helpers ─── */
const STATUS_TABS = ['All', 'Pending', 'Verified', 'Rejected'];

const STATUS_CONFIG = {
  Pending:  { pill: 'bg-amber-500/10 text-amber-500 border-amber-500/20',  dot: 'bg-amber-500' },
  Verified: { pill: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', dot: 'bg-emerald-500' },
  Rejected: { pill: 'bg-rose-500/10 text-rose-500 border-rose-500/20',   dot: 'bg-rose-500' },
};

const fmt = (d) =>
  d ? new Date(d).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }) : '—';

/* ─── skeleton row ─── */
const SkeletonEntry = () => (
  <div className="p-4 border border-border rounded-xl space-y-2">
    <div className="flex justify-between">
      <div className="skeleton h-4 w-36 rounded" />
      <div className="skeleton h-5 w-16 rounded-lg" />
    </div>
    <div className="skeleton h-3 w-48 rounded" />
    <div className="flex justify-between mt-2">
      <div className="skeleton h-3 w-20 rounded" />
      <div className="skeleton h-3 w-24 rounded" />
    </div>
  </div>
);

/* ══════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════ */
const VerificationDashboard = () => {
  const { viewProfile }  = useUserProfile();
  const { addToast }     = useToast();
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading]             = useState(false);
  const [selected, setSelected]           = useState(null);
  const [remarks, setRemarks]             = useState('');
  const [tab, setTab]                     = useState('All');
  const [type, setType]                   = useState('Professional');
  const [submitting, setSubmitting]       = useState(false);
  const [search, setSearch]               = useState('');

  /* ─── fetch ─── */
  const fetchVerifications = useCallback(async () => {
    setLoading(true);
    try {
      const url = type === 'Contractor' ? '/api/contractors' : '/api/admin/verifications';
      const res  = await fetch(url, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const data = await res.json();
      if (data.success) {
        let list = data.data;
        if (type === 'Contractor') {
          list = list.map(c => ({
            ...c,
            companyName:        c.name,
            verificationStatus: c.verified ? 'Verified' : 'Pending',
            isContractor:       true,
            userId:             { name: 'Marketplace Entry', email: c.email || 'N/A', role: 'contractor' },
          }));
        }
        setVerifications(list);
      }
    } catch (err) {
      addToast('Failed to load verifications.', 'error');
    }
    setLoading(false);
  }, [type]);

  useEffect(() => { fetchVerifications(); }, [fetchVerifications]);

  /* ─── update status ─── */
  const updateStatus = async (id, status) => {
    setSubmitting(true);
    try {
      const url    = type === 'Contractor' ? `/api/contractors/${id}/verify` : `/api/admin/verifications/${id}`;
      const method = type === 'Contractor' ? 'PATCH' : 'PUT';
      const body   = type === 'Contractor' ? { verified: status === 'Verified' } : { status, remarks };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        addToast(
          status === 'Verified' ? `"${selected?.companyName}" has been approved.` : `"${selected?.companyName}" has been rejected.`,
          status === 'Verified' ? 'success' : 'error'
        );
        setRemarks('');
        setSelected(null);
        await fetchVerifications();
      } else {
        addToast('Action failed. Please try again.', 'error');
      }
    } catch {
      addToast('Network error. Please try again.', 'error');
    }
    setSubmitting(false);
  };

  /* ─── derived ─── */
  const filtered = verifications.filter(v => {
    const tabOk   = tab === 'All' || v.verificationStatus === tab;
    const searchOk = !search ||
      v.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      v.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      v.userId?.email?.toLowerCase().includes(search.toLowerCase());
    return tabOk && searchOk;
  });

  const isResolved = selected && ['Verified', 'Rejected'].includes(selected.verificationStatus);

  const counts = {
    Pending:  verifications.filter(v => v.verificationStatus === 'Pending').length,
    Verified: verifications.filter(v => v.verificationStatus === 'Verified').length,
    Rejected: verifications.filter(v => v.verificationStatus === 'Rejected').length,
  };

  return (
    <div className="page-container space-y-6">

      {/* ─── Header ─── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-border">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-1">Admin Portal</p>
          <h1 className="text-2xl font-black text-foreground">Compliance & Verification</h1>
          <p className="text-sm text-foreground-muted mt-0.5">
            Review credentials and manage marketplace verification status.
          </p>
        </div>

        {/* Type toggle */}
        <div className="flex bg-foreground/5 p-1 rounded-xl border border-border">
          {[
            { id: 'Professional', icon: <FaShieldAlt className="text-sm" />, label: 'Professionals' },
            { id: 'Contractor',   icon: <FaHardHat   className="text-sm" />, label: 'Contractors' },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => { setType(t.id); setSelected(null); setSearch(''); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                type === t.id ? 'bg-primary text-white shadow-md' : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Summary Stats ─── */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { key: 'Pending',  icon: <Clock size={18} />,      color: 'text-amber-500',   bg: 'bg-amber-500/8  border-amber-500/20' },
          { key: 'Verified', icon: <ShieldCheck size={18} />, color: 'text-emerald-500', bg: 'bg-emerald-500/8 border-emerald-500/20' },
          { key: 'Rejected', icon: <XCircle size={18} />,    color: 'text-rose-500',    bg: 'bg-rose-500/8   border-rose-500/20' },
        ].map(({ key, icon, color, bg }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-3 p-4 rounded-xl border transition-all text-left ${tab === key ? bg : 'border-border bg-card hover:border-primary/20'}`}
          >
            <span className={color}>{icon}</span>
            <div>
              <p className={`text-xl font-black leading-none ${tab === key ? color : 'text-foreground'}`}>{counts[key]}</p>
              <p className="text-[10px] text-foreground-muted uppercase tracking-wide mt-0.5">{key}</p>
            </div>
          </button>
        ))}
      </div>

      {/* ─── Main 2-col layout ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* LEFT — Queue */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl overflow-hidden flex flex-col" style={{ height: '680px' }}>
          {/* Tab bar */}
          <div className="tab-bar border-b-0 border border-b border-border shrink-0">
            {STATUS_TABS.map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`tab-item ${tab === t ? 'active' : ''}`}
              >
                {t}
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${tab === t ? 'bg-primary/20 text-primary' : 'bg-foreground/8 text-foreground-muted'}`}>
                  {t === 'All' ? verifications.length : counts[t] || 0}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="p-3 border-b border-border shrink-0">
            <div className="search-wrapper">
              <Search size={13} className="search-icon" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or email…"
                className="text-sm"
                style={{ paddingLeft: "2.25rem", paddingTop: "0.5rem", paddingBottom: "0.5rem" }}
              />
            </div>
          </div>

          {/* List */}
          <div className="overflow-y-auto flex-1 p-3 space-y-2 custom-scrollbar">
            {loading
              ? [1,2,3,4].map(i => <SkeletonEntry key={i} />)
              : filtered.length === 0
              ? (
                <div className="flex flex-col items-center justify-center h-40 text-foreground-muted gap-2">
                  <FaFilePdf className="text-3xl opacity-20" />
                  <p className="text-sm font-semibold">No entries in this category</p>
                </div>
              )
              : filtered.map(v => {
                const sc    = STATUS_CONFIG[v.verificationStatus] || STATUS_CONFIG.Pending;
                const isActive = selected?._id === v._id;
                return (
                  <div
                    key={v._id}
                    onClick={() => { setSelected(v); setRemarks(''); }}
                    className={`p-4 border rounded-xl cursor-pointer transition-all ${
                      isActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30 hover:bg-foreground/[0.02]'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <div className="min-w-0 flex-1 mr-2">
                        <h3 className="font-semibold text-sm text-foreground truncate">{v.companyName}</h3>
                        <p className="text-[11px] text-foreground-muted truncate">{v.userId?.name} · {v.userId?.email}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border shrink-0 ${sc.pill}`}>
                        {v.verificationStatus}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-md font-bold uppercase">
                        {v.userId?.role}
                      </span>
                      <span className="text-[10px] text-foreground-muted">{fmt(v.createdAt)}</span>
                    </div>
                  </div>
                );
              })
            }
          </div>
        </div>

        {/* RIGHT — Detail Panel */}
        <div className="lg:col-span-3 bg-card border border-border rounded-2xl flex flex-col overflow-hidden" style={{ height: '680px' }}>
          {selected ? (
            <>
              {/* Panel header */}
              <div className="p-5 border-b border-border flex justify-between items-start shrink-0 bg-foreground/[0.02]">
                <div>
                  <h2 className="font-black text-foreground text-base">{selected.companyName}</h2>
                  <p className="text-xs text-foreground-muted mt-0.5">
                    {selected.userId?.role?.toUpperCase()}
                    {selected.panNumber ? ` · PAN: ${selected.panNumber}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${STATUS_CONFIG[selected.verificationStatus]?.pill || 'text-foreground-muted border-border'}`}>
                    {selected.verificationStatus}
                  </span>
                  {!selected.isContractor && (
                    <button
                      onClick={() => viewProfile(selected.userId?._id)}
                      className="px-3 py-1.5 bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider rounded-lg hover:bg-primary/20 transition-all border border-primary/20"
                    >
                      Full Profile
                    </button>
                  )}
                </div>
              </div>

              {/* Body: info sidebar + document viewer */}
              <div className="flex flex-1 overflow-hidden">
                {/* Info sidebar */}
                <div className="w-52 border-r border-border p-4 overflow-y-auto flex-shrink-0 space-y-5 custom-scrollbar">
                  {/* Applicant */}
                  <section>
                    <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Applicant</p>
                    <div className="space-y-3">
                      {[
                        { icon: <FaUser />,     label: 'Name',    value: selected.userId?.name || '—' },
                        { icon: <FaEnvelope />, label: 'Email',   value: selected.userId?.email || '—' },
                        { icon: <FaBuilding />, label: 'Company', value: selected.companyName },
                        ...(selected.panNumber ? [{ icon: <FaIdCard />, label: 'PAN/License', value: selected.panNumber }] : []),
                      ].map(({ icon, label, value }) => (
                        <div key={label} className="flex items-start gap-2">
                          <span className="text-primary/50 mt-0.5 text-xs shrink-0">{icon}</span>
                          <div className="min-w-0">
                            <p className="text-[10px] text-foreground-muted">{label}</p>
                            <p className="text-xs font-semibold text-foreground break-all leading-snug">{value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Timeline */}
                  <section>
                    <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Timeline</p>
                    <div className="space-y-3">
                      <div className="flex items-start gap-2">
                        <FaClock className="text-primary/50 mt-0.5 text-xs shrink-0" />
                        <div>
                          <p className="text-[10px] text-foreground-muted">Submitted</p>
                          <p className="text-xs font-semibold text-foreground">{fmt(selected.createdAt)}</p>
                        </div>
                      </div>
                      {selected.resolvedAt && (
                        <div className="flex items-start gap-2">
                          <FaClock className={`mt-0.5 text-xs shrink-0 ${selected.verificationStatus === 'Verified' ? 'text-emerald-500' : 'text-rose-500'}`} />
                          <div>
                            <p className="text-[10px] text-foreground-muted">
                              {selected.verificationStatus === 'Verified' ? 'Approved' : 'Rejected'}
                            </p>
                            <p className="text-xs font-semibold text-foreground">{fmt(selected.resolvedAt)}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Admin remarks */}
                  {selected.adminRemarks && (
                    <section>
                      <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-2">Admin Notes</p>
                      <p className="text-xs text-foreground leading-relaxed bg-foreground/5 border border-border rounded-lg p-2">
                        {selected.adminRemarks}
                      </p>
                    </section>
                  )}
                </div>

                {/* Document viewer */}
                <div className="flex-1 bg-foreground/[0.03] flex items-center justify-center p-4 overflow-auto">
                  {selected.documents?.registrationCertUrl ? (
                    <img
                      src={selected.documents.registrationCertUrl}
                      alt="Certification Document"
                      className="max-w-full max-h-full object-contain shadow-2xl rounded-xl"
                    />
                  ) : selected.isContractor ? (
                    <div className="card p-8 max-w-sm w-full text-center space-y-4 border-border">
                      <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary font-black text-2xl flex items-center justify-center mx-auto border border-primary/20">
                        {selected.companyName?.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-lg font-black text-foreground">{selected.companyName}</h3>
                        <p className="text-sm text-foreground-muted">{selected.type || 'General Contractor'}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        {[
                          { label: 'Experience',   value: `${selected.experienceYears || 0} yrs` },
                          { label: 'Completed',     value: `${selected.projectsCompleted || 0} projects` },
                          { label: 'Rating',        value: `★ ${selected.rating || 'N/A'}` },
                          { label: 'On-Time',       value: `${selected.onTimePercent || 100}%` },
                        ].map(({ label, value }) => (
                          <div key={label} className="bg-foreground/5 border border-border rounded-xl p-3">
                            <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest">{label}</p>
                            <p className="text-sm font-bold text-foreground mt-0.5">{value}</p>
                          </div>
                        ))}
                      </div>
                      {selected.specialties?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1 justify-center">
                          {selected.specialties.map(s => (
                            <span key={s} className="px-2 py-0.5 rounded-md bg-primary/5 text-primary border border-primary/15 text-[10px] font-bold">
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center space-y-3 text-foreground-muted">
                      <FaFilePdf className="text-5xl text-rose-400/50 mx-auto" />
                      <p className="text-sm font-medium">No certification document uploaded.</p>
                      <p className="text-xs opacity-60">The applicant has not attached credentials.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions footer */}
              {!isResolved ? (
                <div className="p-4 border-t border-border bg-foreground/[0.02] shrink-0">
                  <label className="text-xs font-bold text-foreground-muted uppercase tracking-wide mb-1.5 block">
                    Review Notes{' '}
                    <span className="text-rose-400 normal-case font-medium">
                      ({selected.isContractor ? 'optional' : 'required for rejection'})
                    </span>
                  </label>
                  <textarea
                    className="w-full border border-border rounded-xl p-3 mb-3 min-h-[64px] text-sm text-foreground outline-none focus:border-primary transition-all resize-none"
                    placeholder="Describe any discrepancies or reason for rejection…"
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                  />
                  <div className="flex justify-end gap-3">
                    <button
                      disabled={submitting}
                      onClick={() => updateStatus(selected._id, 'Rejected')}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-colors border border-rose-500/30 text-rose-500 hover:bg-rose-500/8 disabled:opacity-50"
                    >
                      <FaTimesCircle size={13} />
                      {submitting ? 'Processing…' : 'Reject'}
                    </button>
                    <button
                      disabled={submitting}
                      onClick={() => updateStatus(selected._id, 'Verified')}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-colors bg-emerald-600 hover:bg-emerald-500 text-white shadow disabled:opacity-50"
                    >
                      <FaCheckCircle size={13} />
                      {submitting ? 'Processing…' : 'Approve & Verify'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className={`px-5 py-3 border-t text-center text-xs font-bold tracking-wide shrink-0 ${
                  selected.verificationStatus === 'Verified'
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500'
                    : 'bg-rose-500/5 border-rose-500/20 text-rose-500'
                }`}>
                  {selected.verificationStatus === 'Verified' ? '✓ Approved and verified' : '✕ Application rejected'}
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-foreground-muted gap-3">
              <div className="w-16 h-16 rounded-2xl bg-foreground/5 flex items-center justify-center border border-border">
                <FaFilePdf className="text-2xl opacity-30" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-sm">No entry selected</p>
                <p className="text-xs opacity-60 mt-0.5">Select an entry from the queue to review its details.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerificationDashboard;
