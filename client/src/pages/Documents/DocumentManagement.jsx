import React, { useState, useRef } from 'react';
import {
  FileText, Upload, Trash2, Eye, Download, Search,
  FolderOpen, Plus, File, Image, FileCheck, Filter,
  Calendar, HardDrive, CheckCircle2, Clock
} from 'lucide-react';

import axios from 'axios';

const DOC_TYPES = ['All', 'Drawings', 'BOQ', 'Bills', 'Reports', 'Permits', 'Contracts'];

const STATUS_CONFIG = {
  approved: { label:'Approved', class:'badge-success' },
  pending:  { label:'Pending',  class:'badge-warning' },
  review:   { label:'In Review',class:'badge-neutral' },
};

const formatSize = (s) => s;

const DocCard = ({ doc, onDelete }) => (
  <div className="card flex items-center gap-4 py-4 hover:shadow-card group transition-all">
    <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
      style={{ backgroundColor: doc.color + '20', color: doc.color, border: `1.5px solid ${doc.color}40` }}>
      {doc.icon}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-foreground font-semibold text-sm truncate">{doc.name}</p>
      <div className="flex items-center gap-3 mt-0.5">
        <span className="text-foreground-muted text-xs">{doc.type}</span>
        <span className="text-foreground-muted/50">·</span>
        <span className="text-foreground-muted text-xs">{doc.size}</span>
        <span className="text-foreground-muted/50">·</span>
        <span className="text-foreground-muted text-xs flex items-center gap-1"><Calendar size={10}/>{doc.date}</span>
      </div>
    </div>
    <div className="flex items-center gap-3 shrink-0">
      <span className={`badge ${STATUS_CONFIG[doc.status].class}`}>{STATUS_CONFIG[doc.status].label}</span>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
        <button className="p-1.5 rounded-lg text-foreground-muted hover:text-primary hover:bg-primary/10 transition-all"><Eye size={14}/></button>
        <button className="p-1.5 rounded-lg text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all"><Download size={14}/></button>
        <button onClick={() => onDelete(doc.id)} className="p-1.5 rounded-lg text-foreground-muted hover:text-red-500 hover:bg-red-500/10 transition-all"><Trash2 size={14}/></button>
      </div>
    </div>
  </div>
);

const DocumentManagement = () => {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [dragover, setDragover] = useState(false);
  const fileRef = useRef(null);

  const fetchDocs = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/documents', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const formatted = res.data.map(d => ({
        ...d,
        id: d._id,
        size: d.sizeBytes > 1024*1024 ? `${(d.sizeBytes/1024/1024).toFixed(1)} MB` : `${Math.round(d.sizeBytes/1024)} KB`,
        date: new Date(d.createdAt).toISOString().split('T')[0],
        uploader: d.uploaderId?.name || 'User',
        icon: d.type === 'Drawings' ? <Image size={20}/> : <FileText size={20}/>,
        color: '#f97316'
      }));
      setDocs(formatted);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  React.useEffect(() => { fetchDocs(); }, []);

  const filtered = docs.filter(d =>
    (filter === 'All' || d.type === filter) &&
    (!search || d.name.toLowerCase().includes(search.toLowerCase()))
  );

  const handleFiles = async (files) => {
    // Mimic actual upload to backend
    Array.from(files).forEach(async (f, i) => {
      try {
        const payload = {
          name: f.name,
          type: f.name.endsWith('.pdf') ? 'Reports' : f.name.match(/\.(jpg|png|dwg)$/i) ? 'Drawings' : 'BOQ',
          sizeBytes: f.size,
          fileUrl: '/uploads/' + f.name
        };
        await axios.post('http://localhost:5000/api/documents', payload, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        fetchDocs(); // Refresh
      } catch (err) { console.error('Upload failed'); }
    });
  };

  const deleteDoc = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/documents/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchDocs();
    } catch(e) { console.error(e); }
  };

  const totalSize = docs.reduce((s, d) => {
    const n = parseFloat(d.size);
    return s + (d.size.includes('MB') ? n : n/1024);
  }, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-start justify-between mb-8">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><FolderOpen size={12}/> Document Hub</p>
          <h1 className="text-3xl font-black text-foreground">Document Management</h1>
          <p className="text-foreground-muted mt-1 text-sm">Upload and manage drawings, BOQ files, bills, contracts, and project reports</p>
        </div>
        <button onClick={() => fileRef.current?.click()} className="btn btn-primary flex items-center gap-2">
          <Upload size={15}/> Upload Files
        </button>
        <input ref={fileRef} type="file" multiple className="hidden" onChange={e => handleFiles(e.target.files)}/>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label:'Total Documents', value: docs.length,                                              color:'text-foreground',   icon:<FileText size={18}/> },
          { label:'Approved',        value: docs.filter(d=>d.status==='approved').length,             color:'text-emerald-600 dark:text-emerald-400',  icon:<CheckCircle2 size={18}/> },
          { label:'Pending Review',  value: docs.filter(d=>d.status!=='approved').length,             color:'text-amber-500',    icon:<Clock size={18}/> },
          { label:'Total Storage',   value: `${totalSize.toFixed(1)} MB`,                            color:'text-primary',      icon:<HardDrive size={18}/> },
        ].map(s => (
          <div key={s.label} className="card">
            <div className={`mb-2 ${s.color}`}>{s.icon}</div>
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-foreground-muted text-xs mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-2xl p-8 text-center mb-6 transition-all cursor-pointer ${dragover ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-foreground/2'}`}
        onDragOver={e => { e.preventDefault(); setDragover(true); }}
        onDragLeave={() => setDragover(false)}
        onDrop={e => { e.preventDefault(); setDragover(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => fileRef.current?.click()}
      >
        <Upload size={32} className={`mx-auto mb-3 ${dragover ? 'text-primary' : 'text-foreground-muted'}`}/>
        <p className={`font-bold text-sm ${dragover ? 'text-primary' : 'text-foreground'}`}>
          {dragover ? 'Drop files here' : 'Drag & drop files here, or click to browse'}
        </p>
        <p className="text-foreground-muted text-xs mt-1">Supports PDF, DWG, DXF, XLSX, JPG, PNG · Max 50MB each</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted"/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search documents…"
            className="pl-9 text-sm w-full" style={{ padding:'0.6rem 1rem 0.6rem 2.25rem' }}/>
        </div>
        <div className="flex gap-2 flex-wrap">
          {DOC_TYPES.map(t => (
            <button key={t} onClick={() => setFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${filter===t ? 'bg-primary/15 border-primary/40 text-primary' : 'bg-card border-border text-foreground-muted hover:border-primary/30'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Count */}
      <p className="text-foreground-muted text-sm mb-4"><span className="text-foreground font-bold">{filtered.length}</span> document{filtered.length !== 1 ? 's' : ''}</p>

      {/* Doc List */}
      {loading ? (
        <div className="flex justify-center p-12"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"/></div>
      ) : (
      <div className="space-y-2">
        {filtered.map(doc => (
          <DocCard key={doc.id} doc={doc} onDelete={deleteDoc}/>
        ))}
      </div>
      )}

      {filtered.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <FolderOpen size={48} className="text-foreground-muted/30 mb-4"/>
          <p className="text-foreground-muted font-semibold">No documents found</p>
          <p className="text-foreground-muted/60 text-sm mt-1">Upload your first document or adjust your filters</p>
        </div>
      )}
    </div>
  );
};

export default DocumentManagement;
