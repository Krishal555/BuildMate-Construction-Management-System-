import React, { useState, useEffect, useCallback } from 'react';
import {
   FaCheckCircle, FaTimesCircle, FaFilePdf, FaSpinner,
   FaUser, FaEnvelope, FaPhone, FaIdCard, FaClock, FaBuilding
} from 'react-icons/fa';
import { useUserProfile } from '../../context/UserProfileContext.jsx';

const STATUS_TABS = ['All', 'Pending', 'Verified', 'Rejected'];

const statusStyle = {
   Pending: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
   Verified: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
   Rejected: 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400',
};

const fmt = (d) =>
   d
      ? new Date(d).toLocaleString('en-US', {
         year: 'numeric', month: 'short', day: 'numeric',
         hour: '2-digit', minute: '2-digit',
      })
      : '—';

const VerificationDashboard = () => {
   const { viewProfile } = useUserProfile();
   const [verifications, setVerifications] = useState([]);
   const [loading, setLoading] = useState(false);
   const [selected, setSelected] = useState(null);
   const [remarks, setRemarks] = useState('');
   const [tab, setTab] = useState('All');
   const [submitting, setSubmitting] = useState(false);

   const fetchVerifications = useCallback(async () => {
      setLoading(true);
      try {
         const res = await fetch('http://localhost:5000/api/admin/verifications', {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
         });
         const data = await res.json();
         if (data.success) setVerifications(data.data);
      } catch (err) {
         console.error(err);
      }
      setLoading(false);
   }, []);

   useEffect(() => { fetchVerifications(); }, [fetchVerifications]);

   const updateStatus = async (id, status) => {
      setSubmitting(true);
      try {
         const res = await fetch(`http://localhost:5000/api/admin/verifications/${id}`, {
            method: 'PUT',
            headers: {
               'Content-Type': 'application/json',
               Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
            body: JSON.stringify({ status, remarks }),
         });
         if (res.ok) {
            setRemarks('');
            await fetchVerifications();
            // Refresh selected record with new data
            setSelected(prev => prev?._id === id ? { ...prev, verificationStatus: status, adminRemarks: remarks, resolvedAt: new Date().toISOString() } : prev);
         }
      } catch (err) {
         console.error(err);
      }
      setSubmitting(false);
   };

   const filtered = tab === 'All'
      ? verifications
      : verifications.filter(v => v.verificationStatus === tab);

   const isResolved = selected && ['Verified', 'Rejected'].includes(selected.verificationStatus);

   return (
      <div className="p-6 max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
         {/* Header */}
         <div className="mb-6">
            <p className="text-primary font-bold tracking-widest text-xs uppercase">Admin Portal</p>
            <h1 className="text-3xl font-black text-foreground">Supplier &amp; Engineer Verification</h1>
            <p className="text-sm text-foreground-muted mt-1">Review professional credentials and manage account verification status.</p>
         </div>

         {/* Summary Stats */}
         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {['Pending', 'Verified', 'Rejected'].map((s, idx) => (
               <div 
                key={s} 
                className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both"
                style={{ animationDelay: `${idx * 100 + 200}ms` }}
               >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black ${statusStyle[s]}`}>
                     {verifications.filter(v => v.verificationStatus === s).length}
                  </div>
                  <div>
                     <p className="text-xs text-foreground-muted uppercase font-bold tracking-widest">{s}</p>
                     <p className="text-sm font-semibold text-foreground">Applications</p>
                  </div>
               </div>
            ))}
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT — Queue */}
            <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden lg:col-span-1 flex flex-col h-[700px] animate-in fade-in slide-in-from-left-6 duration-1000 delay-500 fill-mode-both">
               {/* Tabs */}
               <div className="flex border-b border-border bg-foreground/5">
                  {STATUS_TABS.map(t => (
                     <button
                        key={t}
                        onClick={() => setTab(t)}
                        className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${tab === t ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-foreground-muted hover:text-foreground'
                           }`}
                     >
                        {t}
                     </button>
                  ))}
               </div>

               <div className="overflow-y-auto flex-1 p-2 space-y-2">
                  {loading && (
                     <div className="flex justify-center items-center h-40">
                        <FaSpinner className="animate-spin text-primary text-2xl" />
                     </div>
                  )}
                  {!loading && filtered.length === 0 && (
                     <p className="text-center text-foreground-muted text-sm p-6">No records in this category.</p>
                  )}
                  {!loading && filtered.map(v => (
                     <div
                        key={v._id}
                        onClick={() => { setSelected(v); setRemarks(''); }}
                        className={`p-4 border rounded-xl cursor-pointer transition-all ${selected?._id === v._id
                              ? 'border-primary bg-primary/5'
                              : 'border-border bg-background hover:border-primary/40'
                           }`}
                     >
                        <div className="flex justify-between items-start mb-1">
                           <div>
                              <h3 className="font-bold text-sm text-foreground">{v.companyName}</h3>
                              <p className="text-[10px] text-foreground-muted">{v.userId?.name} · {v.userId?.email}</p>
                           </div>
                           <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${statusStyle[v.verificationStatus] || 'bg-gray-100 text-gray-500'}`}>
                              {v.verificationStatus}
                           </span>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                           <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded font-bold uppercase">
                              {v.userId?.role}
                           </span>
                           <span className="text-[10px] text-foreground-muted">{fmt(v.createdAt)}</span>
                        </div>
                     </div>
                  ))}
               </div>
            </div>

            {/* RIGHT — Detail Panel */}
            <div className="bg-card border border-border rounded-2xl shadow-sm lg:col-span-2 h-[700px] flex flex-col animate-in fade-in slide-in-from-right-6 duration-1000 delay-700 fill-mode-both">
               {selected ? (
                  <>
                     {/* Panel Header */}
                     <div className="p-4 border-b border-border flex justify-between items-center bg-foreground/5">
                        <div>
                           <h2 className="font-black text-lg text-foreground">{selected.companyName}</h2>
                           <p className="text-xs text-foreground-muted">
                              {selected.userId?.role?.toUpperCase()} · ID/PAN: {selected.panNumber}
                           </p>
                        </div>
                        <div className="flex items-center gap-2">
                           <span className={`text-xs font-bold px-3 py-1 rounded-lg uppercase ${statusStyle[selected.verificationStatus] || 'bg-gray-100 text-gray-500'}`}>
                              {selected.verificationStatus}
                           </span>
                           <button
                              onClick={() => viewProfile(selected.userId?._id)}
                              className="px-3 py-2 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-primary/20 transition-all border border-primary/20"
                           >
                              Full Profile
                           </button>
                        </div>
                     </div>

                     <div className="flex flex-1 overflow-hidden">
                        {/* Applicant Details Sidebar */}
                        <div className="w-56 border-r border-border p-4 overflow-y-auto space-y-4 flex-shrink-0">
                           <div>
                              <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-2">Applicant Info</p>
                              <div className="space-y-3">
                                 <div className="flex items-start gap-2">
                                    <FaUser className="text-primary/50 mt-0.5 flex-shrink-0 text-xs" />
                                    <div>
                                       <p className="text-[10px] text-foreground-muted">Name</p>
                                       <p className="text-xs font-bold text-foreground">{selected.userId?.name || '—'}</p>
                                    </div>
                                 </div>
                                 <div className="flex items-start gap-2">
                                    <FaEnvelope className="text-primary/50 mt-0.5 flex-shrink-0 text-xs" />
                                    <div>
                                       <p className="text-[10px] text-foreground-muted">Email</p>
                                       <p className="text-xs font-bold text-foreground break-all">{selected.userId?.email || '—'}</p>
                                    </div>
                                 </div>
                                 <div className="flex items-start gap-2">
                                    <FaBuilding className="text-primary/50 mt-0.5 flex-shrink-0 text-xs" />
                                    <div>
                                       <p className="text-[10px] text-foreground-muted">Company</p>
                                       <p className="text-xs font-bold text-foreground">{selected.companyName}</p>
                                    </div>
                                 </div>
                                 <div className="flex items-start gap-2">
                                    <FaIdCard className="text-primary/50 mt-0.5 flex-shrink-0 text-xs" />
                                    <div>
                                       <p className="text-[10px] text-foreground-muted">PAN / License</p>
                                       <p className="text-xs font-bold text-foreground">{selected.panNumber}</p>
                                    </div>
                                 </div>
                              </div>
                           </div>

                           <div>
                              <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-2">Timeline</p>
                              <div className="space-y-3">
                                 <div className="flex items-start gap-2">
                                    <FaClock className="text-primary/50 mt-0.5 flex-shrink-0 text-xs" />
                                    <div>
                                       <p className="text-[10px] text-foreground-muted">Submitted</p>
                                       <p className="text-xs font-bold text-foreground">{fmt(selected.createdAt)}</p>
                                    </div>
                                 </div>
                                 {selected.resolvedAt && (
                                    <div className="flex items-start gap-2">
                                       <FaClock className={`mt-0.5 flex-shrink-0 text-xs ${selected.verificationStatus === 'Verified' ? 'text-emerald-500' : 'text-rose-500'}`} />
                                       <div>
                                          <p className="text-[10px] text-foreground-muted">
                                             {selected.verificationStatus === 'Verified' ? 'Approved' : 'Rejected'} At
                                          </p>
                                          <p className="text-xs font-bold text-foreground">{fmt(selected.resolvedAt)}</p>
                                       </div>
                                    </div>
                                 )}
                              </div>
                           </div>

                           {selected.adminRemarks && (
                              <div>
                                 <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1">Admin Remarks</p>
                                 <p className="text-xs text-foreground bg-foreground/5 border border-border rounded-lg p-2 leading-relaxed">{selected.adminRemarks}</p>
                              </div>
                           )}
                        </div>

                        {/* Document Viewer */}
                        <div className="flex-1 bg-gray-900 flex items-center justify-center p-4 overflow-auto">
                           {selected.documents?.registrationCertUrl ? (
                              <img
                                 src={`http://localhost:5000${selected.documents.registrationCertUrl}`}
                                 alt="Certification Document"
                                 className="max-w-full max-h-full object-contain shadow-2xl rounded-lg"
                              />
                           ) : (
                              <div className="text-center space-y-3">
                                 <FaFilePdf className="text-5xl text-red-400 mx-auto" />
                                 <p className="text-sm text-gray-400">No certification document uploaded.</p>
                              </div>
                           )}
                        </div>
                     </div>

                     {/* Actions Footer — only for pending */}
                     {!isResolved && (
                        <div className="p-4 border-t border-border bg-background">
                           <label className="text-xs font-bold text-foreground-muted uppercase mb-1 block">
                              Admin Remarks <span className="text-rose-400">(Required for rejection)</span>
                           </label>
                           <textarea
                              className="w-full border border-border bg-overlay rounded-xl p-3 mb-3 min-h-[70px] text-sm text-foreground outline-none focus:border-primary transition-all resize-none"
                              placeholder="Specify any discrepancies or reason for rejection..."
                              value={remarks}
                              onChange={e => setRemarks(e.target.value)}
                           />
                           <div className="flex justify-end gap-3">
                              <button
                                 disabled={submitting}
                                 onClick={() => updateStatus(selected._id, 'Rejected')}
                                 className="flex items-center gap-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 px-4 py-2 rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
                              >
                                 <FaTimesCircle /> {submitting ? 'Processing...' : 'Reject'}
                              </button>
                              <button
                                 disabled={submitting}
                                 onClick={() => updateStatus(selected._id, 'Verified')}
                                 className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-xl font-bold text-sm transition-colors shadow disabled:opacity-50"
                              >
                                 <FaCheckCircle /> {submitting ? 'Processing...' : 'Approve & Verify'}
                              </button>
                           </div>
                        </div>
                     )}

                     {/* Resolved banner */}
                     {isResolved && (
                        <div className={`p-3 border-t text-center text-xs font-bold tracking-wide ${selected.verificationStatus === 'Verified'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400'
                              : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-400'
                           }`}>
                           {selected.verificationStatus === 'Verified' ? '✅ Approved' : '❌ Rejected'} on {fmt(selected.resolvedAt)}
                        </div>
                     )}
                  </>
               ) : (
                  <div className="flex-1 flex items-center justify-center text-foreground-muted flex-col gap-3">
                     <FaFilePdf className="text-4xl opacity-20" />
                     <p className="font-semibold">Select an application from the queue to review.</p>
                  </div>
               )}
            </div>
         </div>
      </div>
   );
};

export default VerificationDashboard;
