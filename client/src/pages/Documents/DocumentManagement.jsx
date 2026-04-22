import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  FileText, Upload, Trash2, Eye, Download, Search,
  FolderOpen, File, Image, FileCheck, Filter,
  Calendar, HardDrive, CheckCircle2, Clock, Plus,
  FileSpreadsheet, LayoutList, LayoutGrid, RefreshCw
} from 'lucide-react';
import axios from 'axios';
import { useToast } from '../../context/ToastContext.jsx';

/* ─── constants ─── */
const DOC_TYPES = ['All', 'Drawings', 'BOQ', 'Bills', 'Reports', 'Permits', 'Contracts'];

const STATUS_CONFIG = {
  approved: { label: 'Approved', pill: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' },
  pending:  { label: 'Pending',  pill: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
  review:   { label: 'In Review',pill: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
};

const TYPE_ICON = {
  Drawings:  <Image size={17} />,
  BOQ:       <FileSpreadsheet size={17} />,
  Bills:     <FileText size={17} />,
  Reports:   <FileCheck size={17} />,
  Permits:   <File size={17} />,
  Contracts: <FileText size={17} />,
};
const TYPE_COLOR = {
  Drawings: '#3b82f6', BOQ: '#a855f7', Bills: '#10b981',
  Reports: '#f97316', Permits: '#f59e0b', Contracts: '#ef4444',
};

const fmtSize = (bytes) => {
  if (!bytes) return '—';
  if (bytes > 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
};
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

/* ─── skeleton ─── */
const SkeletonRow = () => (
  <tr>
    {[60, 40, 30, 30, 25].map((w, i) => (
      <td key={i} className="px-5 py-4">
        <div className="skeleton h-4 rounded" style={{ width: `${w}%` }} />
      </td>
    ))}
  </tr>
);

/* ══════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════ */
const DocumentManagement = () => {
  const { addToast }                  = useToast();
  const [docs, setDocs]               = useState([]);
  const [loading, setLoading]         = useState(true);
  const [uploading, setUploading]     = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [filter, setFilter]           = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch]           = useState('');
  const [debouncedQ, setDebouncedQ]   = useState('');
  const [dragover, setDragover]       = useState(false);
  const [view, setView]               = useState('table');
  const fileRef = useRef(null);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(search), 280);
    return () => clearTimeout(t);
  }, [search]);

  /* ─── fetch ─── */
  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/documents', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const formatted = (res.data || []).map(d => ({
        ...d,
        id:       d._id,
        size:     fmtSize(d.sizeBytes),
        sizeRaw:  d.sizeBytes || 0,
        date:     fmtDate(d.createdAt),
        uploader: d.uploaderId?.name || 'User',
        icon:     TYPE_ICON[d.type] || <File size={17} />,
        color:    TYPE_COLOR[d.type] || '#f97316',
      }));
      setDocs(formatted);
    } catch {
      addToast('Failed to load documents.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  /* ─── filter ─── */
  const filtered = docs.filter(d => {
    const typeOk   = filter === 'All'       || d.type   === filter;
    const statusOk = statusFilter === 'All' || d.status === statusFilter;
    const searchOk = !debouncedQ || d.name?.toLowerCase().includes(debouncedQ.toLowerCase());
    return typeOk && statusOk && searchOk;
  });

  /* ─── upload ─── */
  const handleFiles = async (files) => {
    if (!files?.length) return;
    setUploading(true);

    // Fake progress bar
    let prog = 0;
    const timer = setInterval(() => {
      prog = Math.min(prog + 8, 90);
      setUploadProgress(prog);
    }, 120);

    const results = await Promise.allSettled(
      Array.from(files).map(async (f) => {
        const payload = {
          name:      f.name,
          type:      f.name.endsWith('.pdf')          ? 'Reports'
                   : /\.(jpg|png|dwg|dxf)$/i.test(f.name) ? 'Drawings'
                   : /\.(xlsx|xls|csv)$/i.test(f.name)    ? 'BOQ'
                   : 'Reports',
          sizeBytes: f.size,
          fileUrl:   `/uploads/${f.name}`,
        };
        return axios.post('/api/documents', payload, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
      })
    );

    clearInterval(timer);
    setUploadProgress(100);

    const succeeded = results.filter(r => r.status === 'fulfilled').length;
    const failed    = results.filter(r => r.status === 'rejected').length;

    setTimeout(async () => {
      setUploading(false);
      setUploadProgress(0);
      await fetchDocs();
      if (succeeded > 0) addToast(`${succeeded} document${succeeded > 1 ? 's' : ''} uploaded successfully.`, 'success');
      if (failed > 0)    addToast(`${failed} upload${failed > 1 ? 's' : ''} failed.`, 'error');
    }, 400);
  };

  /* ─── delete ─── */
  const deleteDoc = async (id, name) => {
    try {
      await axios.delete(`/api/documents/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setDocs(prev => prev.filter(d => d.id !== id));
      addToast(`"${name}" deleted.`, 'success');
    } catch {
      addToast('Failed to delete document.', 'error');
    }
  };

  /* ─── stats ─── */
  const totalSizeBytes = docs.reduce((s, d) => s + (d.sizeRaw || 0), 0);
  const statCards = [
    { label: 'Total Documents', value: docs.length,                               color: 'text-foreground',   icon: <FileText size={16} /> },
    { label: 'Approved',        value: docs.filter(d => d.status === 'approved').length, color: 'text-emerald-500', icon: <CheckCircle2 size={16} /> },
    { label: 'Pending Review',  value: docs.filter(d => d.status !== 'approved').length, color: 'text-amber-500',   icon: <Clock size={16} /> },
    { label: 'Storage Used',    value: fmtSize(totalSizeBytes),                   color: 'text-primary',     icon: <HardDrive size={16} /> },
  ];

  return (
    <div className="page-container space-y-6">

      {/* ─── Header ─── */}
      <div className="flex items-start justify-between pb-5 border-b border-border">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-1 flex items-center gap-1.5">
            <FolderOpen size={11} /> Document Hub
          </p>
          <h1 className="text-2xl font-black text-foreground">Document Management</h1>
          <p className="text-sm text-foreground-muted mt-0.5">
            Upload and manage drawings, BOQ files, bills, contracts, and project reports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchDocs}
            className="p-2.5 rounded-xl border border-border bg-card text-foreground-muted hover:text-primary hover:border-primary/40 transition-all"
            title="Refresh"
          >
            <RefreshCw size={15} />
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="btn btn-primary flex items-center gap-2 text-sm"
            disabled={uploading}
          >
            <Upload size={14} />
            {uploading ? 'Uploading…' : 'Upload Files'}
          </button>
          <input ref={fileRef} type="file" multiple className="hidden" onChange={e => handleFiles(e.target.files)} />
        </div>
      </div>

      {/* ─── Upload Progress ─── */}
      {uploading && (
        <div className="overflow-hidden rounded-xl border border-border bg-card p-4 animate-fade-in">
          <div className="flex justify-between items-center mb-2">
            <p className="text-sm font-semibold text-foreground">Uploading files…</p>
            <p className="text-sm font-bold text-primary">{uploadProgress}%</p>
          </div>
          <div className="h-2 bg-foreground/8 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300 ease-out"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* ─── Stats ─── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map(s => (
          <div key={s.label} className="flex items-center gap-3 p-4 rounded-2xl border border-border bg-card">
            <span className={s.color}>{s.icon}</span>
            <div>
              <p className={`text-xl font-black leading-none ${s.color}`}>{s.value}</p>
              <p className="text-[10px] text-foreground-muted uppercase tracking-wide mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ─── Drop zone ─── */}
      <div
        className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
          dragover
            ? 'border-primary bg-primary/5 shadow-inner'
            : 'border-border hover:border-primary/40 hover:bg-foreground/[0.02]'
        }`}
        onDragOver={e => { e.preventDefault(); setDragover(true); }}
        onDragLeave={() => setDragover(false)}
        onDrop={e => { e.preventDefault(); setDragover(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => fileRef.current?.click()}
      >
        <Upload size={28} className={`mx-auto mb-2 ${dragover ? 'text-primary' : 'text-foreground-muted opacity-40'}`} />
        <p className={`font-semibold text-sm ${dragover ? 'text-primary' : 'text-foreground'}`}>
          {dragover ? 'Drop files to upload' : 'Drag & drop files here, or click to browse'}
        </p>
        <p className="text-foreground-muted text-xs mt-1">Supports PDF, DWG, DXF, XLSX, JPG, PNG · Max 50 MB each</p>
      </div>

      {/* ─── Controls ─── */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="search-wrapper flex-1 min-w-0">
          <Search size={13} className="search-icon" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search documents…"
            className="text-sm"
            style={{ paddingLeft: "2.25rem", paddingTop: "0.55rem", paddingBottom: "0.55rem" }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="select-compact rounded-xl border border-border bg-card text-sm text-foreground-muted px-3 py-2.5"
          style={{ paddingRight: '1rem', paddingLeft: '0.75rem', width: 'auto', appearance: 'auto' }}
        >
          <option value="All">All Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="review">In Review</option>
        </select>

        <div className="view-toggle">
          <button className={`view-toggle-btn ${view === 'table' ? 'active' : ''}`} onClick={() => setView('table')} title="List view"><LayoutList size={15} /></button>
          <button className={`view-toggle-btn ${view === 'grid'  ? 'active' : ''}`} onClick={() => setView('grid')}  title="Grid view"><LayoutGrid size={15} /></button>
        </div>
      </div>

      {/* ─── Type filters ─── */}
      <div className="tab-bar border-border/50 bg-card/50 backdrop-blur-sm self-start overflow-x-auto">
        {DOC_TYPES.map(t => (
          <button key={t} onClick={() => setFilter(t)} className={`tab-item ${filter === t ? 'active' : ''}`}>
            {t}
            <span className={`ml-1.5 text-[9px] font-black px-1.5 py-0.5 rounded-full ${filter === t ? 'bg-primary/20 text-primary border border-primary/20' : 'bg-foreground/5 border border-border/50'}`}>
              {t === 'All' ? docs.length : docs.filter(d => d.type === t).length}
            </span>
          </button>
        ))}
      </div>

      {/* ─── Result count ─── */}
      <p className="text-sm text-foreground-muted">
        <span className="text-foreground font-semibold">{filtered.length}</span> document{filtered.length !== 1 ? 's' : ''}
      </p>

      {/* ════════════════════════=
            TABLE VIEW
      ════════════════════════ */}
      {view === 'table' && (
        <div className="table-wrapper">
          <table className="data-table table-sticky">
            <thead>
              <tr>
                <th>Document</th>
                <th>Type</th>
                <th>Size</th>
                <th>Uploaded</th>
                <th>Status</th>
                <th>Uploader</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? [1,2,3,4,5].map(i => <SkeletonRow key={i} />)
                : filtered.length === 0
                ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-2 text-foreground-muted">
                        <FolderOpen size={32} className="opacity-20" />
                        <p className="font-semibold text-sm">No documents found</p>
                        <p className="text-xs opacity-60">Upload a file or adjust your filters.</p>
                      </div>
                    </td>
                  </tr>
                )
                : filtered.map(doc => {
                  const sc = STATUS_CONFIG[doc.status] || STATUS_CONFIG.pending;
                  return (
                    <tr key={doc.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: doc.color + '18', color: doc.color }}>
                            {doc.icon}
                          </div>
                          <p className="font-medium text-foreground text-sm truncate max-w-[200px]">{doc.name}</p>
                        </div>
                      </td>
                      <td>
                        <span className="text-xs text-foreground-muted">{doc.type}</span>
                      </td>
                      <td className="text-foreground-muted text-xs">{doc.size}</td>
                      <td className="text-foreground-muted text-xs whitespace-nowrap">{doc.date}</td>
                      <td>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${sc.pill}`}>{sc.label}</span>
                      </td>
                      <td className="text-foreground-muted text-xs">{doc.uploader}</td>
                      <td>
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            className="p-1.5 rounded-lg text-foreground-muted hover:text-primary hover:bg-primary/8 transition-all"
                            title="Preview"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            className="p-1.5 rounded-lg text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all"
                            title="Download"
                          >
                            <Download size={13} />
                          </button>
                          <button
                            onClick={() => deleteDoc(doc.id, doc.name)}
                            className="p-1.5 rounded-lg text-foreground-muted hover:text-rose-500 hover:bg-rose-500/8 transition-all"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      )}

      {/* ════════════════════════
            GRID VIEW
      ════════════════════════ */}
      {view === 'grid' && (
        loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="card p-5 space-y-3">
                <div className="flex gap-3">
                  <div className="skeleton w-10 h-10 rounded-xl" />
                  <div className="flex-1 space-y-1.5">
                    <div className="skeleton h-4 w-3/4 rounded" />
                    <div className="skeleton h-3 w-1/2 rounded" />
                  </div>
                </div>
                <div className="skeleton h-3 w-1/3 rounded" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FolderOpen size={26} /></div>
            <div>
              <p className="font-semibold text-foreground text-sm">No documents found</p>
              <p className="text-xs text-foreground-muted mt-0.5">Upload your first document or adjust your filters.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(doc => {
              const sc = STATUS_CONFIG[doc.status] || STATUS_CONFIG.pending;
              return (
                <div key={doc.id} className="card flex flex-col gap-3 p-5 group hover:border-primary/30 transition-all">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: doc.color + '18', color: doc.color, border: `1px solid ${doc.color}30` }}>
                        {doc.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground text-sm truncate">{doc.name}</p>
                        <p className="text-[11px] text-foreground-muted">{doc.type} · {doc.size}</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border shrink-0 ${sc.pill}`}>{sc.label}</span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border/60">
                    <div className="flex items-center gap-1 text-foreground-muted text-[11px]">
                      <Calendar size={11} />{doc.date}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                      <button className="p-1.5 rounded-lg text-foreground-muted hover:text-primary hover:bg-primary/8 transition-all"><Eye size={13} /></button>
                      <button className="p-1.5 rounded-lg text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all"><Download size={13} /></button>
                      <button onClick={() => deleteDoc(doc.id, doc.name)} className="p-1.5 rounded-lg text-foreground-muted hover:text-rose-500 hover:bg-rose-500/8 transition-all"><Trash2 size={13} /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};

export default DocumentManagement;
