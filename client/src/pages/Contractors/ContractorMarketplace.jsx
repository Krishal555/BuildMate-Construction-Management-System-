import React, { useState } from 'react';
import {
  Star, MapPin, Phone, Mail, Award, CheckCircle2, Shield,
  Search, ExternalLink, Users, Clock, TrendingUp, Briefcase,
  Building2, X
} from 'lucide-react';
import { getVerifiedSuppliers } from '../../services/dashboardService.js';

const SPECIALTIES = ['All', 'RCC Buildings', 'Residential', 'Commercial', 'Industrial Buildings', 'Luxury Homes', 'Green Buildings'];

const Stars = ({ r }) => (
  <div className="flex gap-0.5">
    {[1,2,3,4,5].map(s => <Star key={s} size={12} className={r >= s ? 'text-amber-500 fill-amber-500' : 'text-foreground-muted/30 fill-foreground-muted/10'} />)}
  </div>
);

const ProfileModal = ({ c, onClose }) => {
  if (!c) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-card border border-border rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-modal">
        <div className="sticky top-0 bg-card z-10 p-5 border-b border-border flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg shrink-0"
            style={{ backgroundColor: c.color + '22', border: `2px solid ${c.color}55` }}>
            <span style={{ color: c.color }}>{c.avatar}</span>
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-foreground">{c.name}</h2>
                <p className="text-foreground-muted text-xs">{c.type} · {c.location}</p>
              </div>
              {c.verified && <span className="badge badge-success flex items-center gap-1"><Shield size={9}/> Verified</span>}
            </div>
            <div className="flex items-center gap-2 mt-1"><Stars r={c.rating}/><span className="text-amber-500 font-bold text-sm">{c.rating}</span><span className="text-foreground-muted text-xs">({c.reviews})</span></div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-foreground-muted hover:text-foreground hover:bg-foreground/5"><X size={16}/></button>
        </div>
        <div className="p-5 space-y-5">
          <p className="text-foreground-muted text-sm leading-relaxed">{c.bio}</p>
          <div className="grid grid-cols-4 gap-3">
            {[{l:'Projects',v:c.projects,i:<Briefcase size={14}/>},{l:'Experience',v:c.experience,i:<Clock size={14}/>},{l:'On-Time',v:`${c.onTime}%`,i:<CheckCircle2 size={14}/>},{l:'Budget',v:`${c.budget}%`,i:<TrendingUp size={14}/>}].map(s => (
              <div key={s.l} className="card py-3 text-center">
                <div className="flex justify-center text-foreground-muted mb-1">{s.i}</div>
                <p className="text-foreground font-bold text-sm">{s.v}</p>
                <p className="text-foreground-muted text-xs">{s.l}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="data-label mb-2">Specializations</p>
            <div className="flex flex-wrap gap-2">{c.specialties.map(s => <span key={s} className="badge badge-neutral text-xs">{s}</span>)}</div>
          </div>
          <div>
            <p className="data-label mb-2">Certifications</p>
            <div className="flex flex-wrap gap-2">{c.certifications.map(cert => <span key={cert} className="badge badge-primary flex items-center gap-1 text-xs"><Award size={9}/>{cert}</span>)}</div>
          </div>
          <div className="card space-y-2">
            <p className="data-label mb-1">Contact</p>
            <div className="flex items-center gap-2 text-foreground text-sm"><Phone size={13} className="text-foreground-muted"/>{c.phone}</div>
            <div className="flex items-center gap-2 text-foreground text-sm"><Mail size={13} className="text-foreground-muted"/>{c.email}</div>
            <div className="flex items-center gap-2 text-foreground text-sm"><Building2 size={13} className="text-foreground-muted"/>{c.priceRange}</div>
          </div>
          <div className="flex gap-3">
            <a href={`tel:${c.phone}`} className="btn btn-secondary flex-1 flex items-center justify-center gap-2"><Phone size={14}/> Call</a>
            <a href={`mailto:${c.email}`} className="btn btn-primary flex-1 flex items-center justify-center gap-2"><Mail size={14}/> Email</a>
          </div>
        </div>
      </div>
    </div>
  );
};

const ContractorCard = ({ c, onView }) => (
  <div className={`card transition-all hover:-translate-y-0.5 hover:shadow-modal cursor-pointer group ${c.featured ? 'border-primary/25' : ''}`}>
    {c.featured && <p className="data-label text-primary flex items-center gap-1 mb-3"><Award size={10}/> Featured</p>}
    <div className="flex items-start gap-3 mb-3">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-black shrink-0"
        style={{ backgroundColor: c.color + '22', border: `1.5px solid ${c.color}55` }}>
        <span className="text-sm font-black" style={{ color: c.color }}>{c.avatar}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-foreground font-bold text-sm leading-snug">{c.name}</h3>
            <p className="text-foreground-muted text-xs">{c.type}</p>
          </div>
          {c.verified && <span className="badge badge-success flex items-center gap-1 shrink-0"><Shield size={8}/> Verified</span>}
        </div>
        <div className="flex items-center gap-1 mt-1"><MapPin size={10} className="text-foreground-muted"/><span className="text-foreground-muted text-xs">{c.location}</span></div>
      </div>
    </div>

    <div className="flex items-center gap-2 mb-3"><Stars r={c.rating}/><span className="text-amber-500 font-bold text-sm">{c.rating}</span><span className="text-foreground-muted text-xs">({c.reviews})</span></div>

    <div className="grid grid-cols-3 gap-2 py-3 border-y border-border mb-3 text-center">
      <div><p className="text-foreground font-bold text-sm">{c.projectsCompleted}</p><p className="text-foreground-muted text-xs">Projects</p></div>
      <div><p className="text-foreground font-bold text-sm">{c.experienceYears}y</p><p className="text-foreground-muted text-xs">Exp.</p></div>
      <div><p className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">{c.onTimePercent}%</p><p className="text-foreground-muted text-xs">On-Time</p></div>
    </div>

    <div className="flex flex-wrap gap-1.5 mb-3">
      {c.specialties.map(s => <span key={s} className="badge badge-neutral text-[10px]">{s}</span>)}
    </div>
    <p className="text-xs text-foreground-muted mb-4 font-medium">{c.priceRange}</p>

    <button onClick={() => onView(c)}
      className="btn btn-secondary w-full flex items-center justify-center gap-2 text-xs">
      <ExternalLink size={13}/> View Profile & Contact
    </button>
  </div>
);

const ContractorMarketplace = () => {
  const [contractors, setContractors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [minRating, setMinRating] = useState(0);
  const [selected, setSelected] = useState(null);

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');

        // Fetch verified marketplace contractors (Contractor collection, verified=true)
        const contRes = await fetch('/api/contractors?verified=true');
        const contJson = await contRes.json();
        const contractorList = contJson.success ? contJson.data : (contJson || []);

        // Fetch ONLY verified supplier user accounts (role=supplier AND verified=true)
        const suppRes = await getVerifiedSuppliers(token).catch(() => ({ data: [] }));
        const supplierList = Array.isArray(suppRes) ? suppRes : (suppRes.data || []);

        // Normalize verified suppliers to match contractor card shape
        const mappedSuppliers = supplierList.map(s => ({
          _id:             s._id,
          name:            s.company || s.name,
          type:            'Material Supplier',
          location:        s.address || 'Nepal',
          rating:          4.5,
          reviews:         10,
          projectsCompleted: 0,
          experienceYears: 0,
          specialties:     ['Materials', 'Logistics'],
          verified:        true,   // only verified=true users reach here
          featured:        false,
          avatar:          (s.name || s.company || '?').charAt(0).toUpperCase(),
          color:           '#3b82f6',
          phone:           s.phoneNumber || s.phone || 'N/A',
          email:           s.email || 'N/A',
          priceRange:      'Variable Rates',
          bio:             `Verified material supplier on BuildMate. Contact via email or phone for pricing.`,
          certifications:  ['Admin Verified'],
          onTimePercent:   98,
          isSupplier:      true,
        }));

        setContractors([...contractorList, ...mappedSuppliers]);
      } catch (err) {
        console.error('Marketplace fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filtered = contractors.filter(c => {
    const q = search.toLowerCase();
    return (
      (!search || c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q)) &&
      (specialty === 'All' || c.specialties.includes(specialty)) &&
      c.rating >= minRating
    );
  });

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-8">
        <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Users size={12}/> Unified Network</p>
        <h1 className="text-3xl font-black text-foreground">Marketplace: Contractors & Suppliers</h1>
        <p className="text-foreground-muted mt-1 text-sm">Find verified, rated contractors and material suppliers for your project across Nepal</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Verified Contractors', value: '200+', color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Projects Completed',   value: '5,800+', color: 'text-blue-600 dark:text-blue-400' },
          { label: 'Avg. Rating',          value: '4.7 ★',  color: 'text-amber-500' },
          { label: 'Districts Covered',    value: '77',      color: 'text-violet-600 dark:text-violet-400' },
        ].map(s => (
          <div key={s.label} className="card text-center py-4">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-foreground-muted text-xs mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted"/>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search contractor or location…"
              className="pl-9 text-sm" style={{ padding: '0.6rem 1rem 0.6rem 2.25rem' }} />
          </div>
          <select value={specialty} onChange={e => setSpecialty(e.target.value)} className="text-sm select-compact w-full appearance-auto"
            style={{ padding: '0.6rem 1rem' }}>
            {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
          </select>
          <div className="flex items-center gap-3">
            <span className="text-foreground-muted text-sm whitespace-nowrap shrink-0">Min Rating:</span>
            <input type="range" min="0" max="5" step="0.5" value={minRating} onChange={e => setMinRating(Number(e.target.value))} className="flex-1 accent-primary"/>
            <span className="text-primary font-bold text-sm w-8 shrink-0">{minRating}★</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <p className="text-foreground-muted text-sm"><span className="text-foreground font-bold">{filtered.length}</span> contractors found</p>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"/></div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <Users size={48} className="text-foreground-muted/30 mb-4"/>
          <p className="text-foreground-muted font-semibold">No contractors found</p>
          <p className="text-foreground-muted/60 text-sm mt-1">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Contractors Section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px flex-1 bg-border"/>
              <h2 className="text-xs font-black uppercase tracking-[0.3em] text-foreground-muted">Verified Contractors</h2>
              <div className="h-px flex-1 bg-border"/>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.filter(c => !c.isSupplier).map(c => <ContractorCard key={c._id || c.id} c={c} onView={setSelected}/>)}
              {filtered.filter(c => !c.isSupplier).length === 0 && <p className="col-span-full text-center text-foreground-muted text-xs italic py-4">No contractors match your filters</p>}
            </div>
          </div>

          {/* Suppliers Section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px flex-1 bg-border"/>
              <h2 className="text-xs font-black uppercase tracking-[0.3em] text-foreground-muted">Verified Suppliers</h2>
              <div className="h-px flex-1 bg-border"/>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.filter(c => c.isSupplier).map(c => <ContractorCard key={c._id || c.id} c={c} onView={setSelected}/>)}
              {filtered.filter(c => c.isSupplier).length === 0 && <p className="col-span-full text-center text-foreground-muted text-xs italic py-4">No suppliers match your filters</p>}
            </div>
          </div>
        </div>
      )}

      {selected && <ProfileModal c={selected} onClose={() => setSelected(null)}/>}
    </div>
  );
};

export default ContractorMarketplace;
