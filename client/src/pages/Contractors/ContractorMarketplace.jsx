import React, { useState } from 'react';
import {
  Star, MapPin, Phone, Mail, Award, CheckCircle2, Shield,
  Search, ExternalLink, Users, Clock, TrendingUp, Briefcase,
  Building2, X, LayoutGrid, List
} from 'lucide-react';
import { getUsers } from '../../services/dashboardService.js';
import { AuthContext } from '../../context/AuthContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';

const SPECIALTIES = ['All', 'RCC Buildings', 'Residential', 'Commercial', 'Industrial Buildings', 'Luxury Homes', 'Green Buildings'];

const Stars = ({ r }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map(s => <Star key={s} size={12} className={r >= s ? 'text-amber-500 fill-amber-500' : 'text-foreground-muted/30 fill-foreground-muted/10'} />)}
  </div>
);

const ProfileModal = ({ c, onClose, onToggleStatus, currentUser }) => {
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
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{c.name}</h2>
                <p className="text-gray-500 text-sm">{c.type} · {c.location}</p>
              </div>
              {c.verified ? (
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 text-xs font-semibold"><Shield size={12} /> Verified</span>
              ) : (
                <span className="px-2.5 py-1 rounded-md bg-gray-50 text-gray-600 border border-gray-200 flex items-center gap-1 text-xs font-medium">Unverified</span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-2"><Stars r={c.rating} /><span className="text-amber-500 font-bold text-sm">{c.rating}</span><span className="text-gray-400 text-xs">({c.reviews} reviews)</span></div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-5">
          <p className="text-foreground-muted text-sm leading-relaxed">{c.bio}</p>
          <div className="grid grid-cols-4 gap-3">
            {[{ l: 'Projects', v: c.projects, i: <Briefcase size={14} /> }, { l: 'Experience', v: c.experience, i: <Clock size={14} /> }, { l: 'On-Time', v: `${c.onTime}%`, i: <CheckCircle2 size={14} /> }, { l: 'Budget', v: `${c.budget}%`, i: <TrendingUp size={14} /> }].map(s => (
              <div key={s.l} className="card py-3 text-center">
                <div className="flex justify-center text-foreground-muted mb-1">{s.i}</div>
                <p className="text-foreground font-bold text-sm">{s.v}</p>
                <p className="text-foreground-muted text-xs">{s.l}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">Specializations</p>
            <div className="flex flex-wrap gap-2">{c.specialties.map(s => <span key={s} className="px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 text-xs">{s}</span>)}</div>
          </div>
          {c.certifications && c.certifications.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">Certifications</p>
              <div className="flex flex-wrap gap-2">{c.certifications.map(cert => <span key={cert} className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-100 flex items-center gap-1 text-xs"><Award size={12} />{cert}</span>)}</div>
            </div>
          )}
          <div className="card space-y-2 border-none shadow-none bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl">
            <p className="data-label mb-1">Contact</p>
            <div className="flex items-center gap-2 text-foreground text-sm"><Phone size={13} className="text-foreground-muted" />{c.phone}</div>
            <div className="flex items-center gap-2 text-foreground text-sm"><Mail size={13} className="text-foreground-muted" />{c.email}</div>
            <div className="flex items-center gap-2 text-foreground text-sm"><Building2 size={13} className="text-foreground-muted" />{c.priceRange}</div>
          </div>
          <div className="flex gap-3">
            <a href={`tel:${c.phone}`} className="btn btn-secondary flex-1 flex items-center justify-center gap-2"><Phone size={14} /> Call</a>
            <a href={`mailto:${c.email}`} className="btn btn-primary flex-1 flex items-center justify-center gap-2"><Mail size={14} /> Email</a>
          </div>
          {currentUser?.role === 'admin' && (
            <div className="mt-4 pt-4 border-t border-border flex justify-end">
              <button
                onClick={() => onToggleStatus(c._id, c.isActive)}
                className={`btn btn-sm ${c.isActive ? 'btn-danger' : 'btn-success'}`}
              >
                {c.isActive ? 'Deactivate Account' : 'Activate Account'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ContractorCard = ({ c, onView, currentUser }) => (
  <div className={`card transition-all hover:-translate-y-0.5 hover:shadow-modal cursor-pointer group ${c.featured ? 'border-primary/25' : ''}`}>
    {c.featured && <p className="data-label text-primary flex items-center gap-1 mb-3"><Award size={10} /> Featured</p>}
    <div className="flex items-start gap-3 mb-3">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-black shrink-0"
        style={{ backgroundColor: c.color + '22', border: `1.5px solid ${c.color}55` }}>
        <span className="text-sm font-black" style={{ color: c.color }}>{c.avatar}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-gray-900 dark:text-white font-bold text-sm leading-snug">{c.name}</h3>
            <p className="text-gray-500 text-xs mt-0.5">{c.type}</p>
          </div>
          {c.verified ? (
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center gap-1 shrink-0 text-[10px] font-bold"><Shield size={10} /> Verified</span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-gray-50 text-gray-500 border border-gray-200 flex items-center gap-1 shrink-0 text-[10px] font-medium">Unverified</span>
          )}
          {currentUser?.role === 'admin' && !c.isActive && (
            <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 flex items-center gap-1 shrink-0 text-[10px] font-bold">Deactivated</span>
          )}
        </div>
        <div className="flex items-center gap-1 mt-1.5"><MapPin size={12} className="text-gray-400" /><span className="text-gray-500 text-xs">{c.location}</span></div>
      </div>
    </div>

    <div className="flex items-center gap-2 mb-3"><Stars r={c.rating} /><span className="text-amber-500 font-bold text-sm">{c.rating}</span><span className="text-foreground-muted text-xs">({c.reviews})</span></div>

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
      <ExternalLink size={13} /> View Profile & Contact
    </button>
  </div>
);

const ContractorListItem = ({ c, onView, currentUser }) => (
  <div className={`card transition-all hover:-translate-y-0.5 hover:shadow-modal cursor-pointer group flex flex-col md:flex-row md:items-center justify-between p-4 gap-4 ${c.featured ? 'border-primary/25' : ''}`}>
    <div className="flex items-center gap-4 flex-1 min-w-0">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-black shrink-0"
        style={{ backgroundColor: c.color + '22', border: `1.5px solid ${c.color}55` }}>
        <span className="text-sm font-black" style={{ color: c.color }}>{c.avatar}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h3 className="text-gray-900 dark:text-white font-bold text-sm leading-snug">{c.name}</h3>
          {c.verified ? (
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center gap-1 shrink-0 text-[10px] font-bold"><Shield size={10} /> Verified</span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-gray-50 text-gray-500 border border-gray-200 flex items-center gap-1 shrink-0 text-[10px] font-medium">Unverified</span>
          )}
          {c.featured && <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center gap-1 shrink-0 text-[10px] font-bold"><Award size={10} /> Featured</span>}
          {currentUser?.role === 'admin' && !c.isActive && (
            <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 flex items-center gap-1 shrink-0 text-[10px] font-bold">Deactivated</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
          <span>{c.type}</span>
          <span className="flex items-center gap-1"><MapPin size={12} /> {c.location}</span>
          <span className="flex items-center gap-1 text-amber-500 font-bold"><Star size={12} className="fill-amber-500" /> {c.rating} <span className="text-gray-400 font-normal">({c.reviews})</span></span>
        </div>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-4 shrink-0 md:pl-4 md:border-l border-border/50 md:ml-4">
      <div className="flex gap-4">
        <div className="text-center"><p className="text-gray-900 dark:text-white font-bold text-sm">{c.projectsCompleted}</p><p className="text-gray-500 text-[10px]">Projects</p></div>
        <div className="text-center"><p className="text-gray-900 dark:text-white font-bold text-sm">{c.experienceYears}y</p><p className="text-gray-500 text-[10px]">Exp.</p></div>
        <div className="text-center"><p className="text-emerald-600 font-bold text-sm">{c.onTimePercent}%</p><p className="text-gray-500 text-[10px]">On-Time</p></div>
      </div>
      <button onClick={() => onView(c)} className="btn btn-secondary shrink-0 text-xs px-4 py-2 flex items-center gap-2 mt-2 md:mt-0 w-full md:w-auto justify-center">
        <ExternalLink size={13} /> View Profile
      </button>
    </div>
  </div>
);

const ContractorMarketplace = () => {
  const [contractors, setContractors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [minRating, setMinRating] = useState(0);
  const [selected, setSelected] = useState(null);

  const { user: currentUser } = React.useContext(AuthContext);

  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('contractorViewMode') || 'grid';
  });

  React.useEffect(() => {
    localStorage.setItem('contractorViewMode', viewMode);
  }, [viewMode]);

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');

        // Fetch ALL marketplace contractors
        const contRes = await fetch('/api/contractors');
        const contJson = await contRes.json();
        const contractorList = Array.isArray(contJson.success ? contJson.data : contJson) 
          ? (contJson.success ? contJson.data : contJson) 
          : [];

        // Fetch ALL users
        const allUsersRes = await getUsers(token).catch(() => ([]));
        const allUsers = Array.isArray(allUsersRes) ? allUsersRes : (allUsersRes.data || []);

        const supplierList = allUsers.filter(u => u.role === 'supplier');
        const contractorUserList = allUsers.filter(u => u.role === 'contractor');

        // Normalize suppliers to match contractor card shape
        const mappedSuppliers = supplierList.map(s => ({
          _id: s._id,
          name: s.company || s.name,
          type: 'Material Supplier',
          location: s.address || 'Nepal',
          rating: 4.5,
          reviews: 10,
          projectsCompleted: 0,
          experienceYears: 0,
          specialties: ['Materials', 'Logistics'],
          verified: !!s.verified,
          featured: false,
          avatar: (s.name || s.company || '?').charAt(0).toUpperCase(),
          color: '#3b82f6',
          phone: s.phoneNumber || s.phone || 'N/A',
          email: s.email || 'N/A',
          priceRange: 'Variable Rates',
          bio: `Material supplier on BuildMate. Contact via email or phone for pricing.`,
          certifications: s.verified ? ['Admin Verified'] : [],
          onTimePercent: 98,
          isSupplier: true,
          isActive: s.isActive !== false,
        }));

        // Normalize contractor users to match contractor card shape
        const mappedContractors = contractorUserList.map(c => ({
          _id: c._id,
          name: c.company || c.name,
          type: 'General Contractor',
          location: c.address || 'Nepal',
          rating: 4.8,
          reviews: 15,
          projectsCompleted: 0,
          experienceYears: 0,
          specialties: ['Residential', 'Commercial'],
          verified: !!c.verified,
          featured: false,
          avatar: (c.name || c.company || '?').charAt(0).toUpperCase(),
          color: '#10b981',
          phone: c.phoneNumber || c.phone || 'N/A',
          email: c.email || 'N/A',
          priceRange: 'Variable Rates',
          bio: `Contractor on BuildMate. Contact via email or phone for pricing.`,
          certifications: c.verified ? ['Admin Verified'] : [],
          onTimePercent: 95,
          isSupplier: false,
          isActive: c.isActive !== false,
        }));

        // Combine unique contractors (from Contractor collection + User collection)
        const combinedContractors = [...contractorList, ...mappedContractors];
        const uniqueContractors = Array.from(new Map(combinedContractors.map(item => [item._id || item.id, item])).values());

        setContractors([...uniqueContractors, ...mappedSuppliers]);
      } catch (err) {
        console.error('Marketplace fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleToggleStatus = async (userId, currentStatus) => {
    try {
      const token = localStorage.getItem('token');
      const action = currentStatus ? 'deactivate' : 'activate';
      const res = await fetch(`/api/admin/users/${userId}/${action}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason: 'Admin control action' })
      });

      if (res.ok) {
        setContractors(prev => prev.map(c => c._id === userId ? { ...c, isActive: !currentStatus } : c));
        if (selected && selected._id === userId) {
          setSelected(prev => ({ ...prev, isActive: !currentStatus }));
        }
      } else {
        alert('Failed to update status');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating user status');
    }
  };

  const filtered = contractors.filter(c => {
    const q = search.toLowerCase();
    return (
      (!search || c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q)) &&
      (specialty === 'All' || c.specialties.includes(specialty)) &&
      c.rating >= minRating
    );
  });

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fadeIn">
      <PageHeader
        eyebrow="Marketplace"
        title="Contractors & Suppliers"
        description="Find verified contractors and suppliers across Nepal, then review profiles before you contact them."
        className="mb-8"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Providers', value: contractors.length > 0 ? contractors.length : '100+', color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Projects Completed', value: '5,800+', color: 'text-blue-600 dark:text-blue-400' },
          { label: 'Avg. Rating', value: '4.7 ★', color: 'text-amber-500' },
          { label: 'Districts Covered', value: '77', color: 'text-violet-600 dark:text-violet-400' },
        ].map(s => (
          <Card key={s.label} className="text-center py-4">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-foreground-muted text-xs mt-0.5">{s.label}</p>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search contractor or location"
            className="text-sm"
          />
          <select value={specialty} onChange={e => setSpecialty(e.target.value)} className="text-sm select-compact w-full appearance-auto"
            style={{ padding: '0.6rem 1rem' }}>
            {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
          </select>
          <div className="flex items-center gap-3">
            <span className="text-foreground-muted text-sm whitespace-nowrap shrink-0">Min Rating:</span>
            <input type="range" min="0" max="5" step="0.5" value={minRating} onChange={e => setMinRating(Number(e.target.value))} className="flex-1 accent-primary" />
            <span className="text-primary font-bold text-sm w-8 shrink-0">{minRating}★</span>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <p className="text-gray-500 text-sm"><span className="text-gray-900 dark:text-white font-bold">{filtered.length}</span> providers found</p>
        <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
          <Button
            onClick={() => setViewMode('grid')}
            variant="ghost"
            className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow text-primary' : 'text-gray-500 hover:text-gray-900'}`}
          >
            <LayoutGrid size={16} />
          </Button>
          <Button
            onClick={() => setViewMode('list')}
            variant="ghost"
            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white dark:bg-gray-700 shadow text-primary' : 'text-gray-500 hover:text-gray-900'}`}
          >
            <List size={16} />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <Users size={48} className="text-foreground-muted/30 mb-4" />
          <p className="text-foreground-muted font-semibold">No providers found</p>
          <p className="text-foreground-muted/60 text-sm mt-1">Try changing your search or filters.</p>
        </Card>
      ) : (
        <div className="space-y-12">
          {/* Contractors Section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Contractors</h2>
              <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
            </div>
            <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" : "flex flex-col gap-4"}>
              {filtered.filter(c => !c.isSupplier).map(c =>
                viewMode === 'grid'
                  ? <ContractorCard key={c._id || c.id} c={c} onView={setSelected} currentUser={currentUser} />
                  : <ContractorListItem key={c._id || c.id} c={c} onView={setSelected} currentUser={currentUser} />
              )}
              {filtered.filter(c => !c.isSupplier).length === 0 && <p className="col-span-full text-center text-gray-500 text-sm py-4">No contractors match your search</p>}
            </div>
          </div>

          {/* Suppliers Section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Material Suppliers</h2>
              <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
            </div>
            <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" : "flex flex-col gap-4"}>
              {filtered.filter(c => c.isSupplier).map(c =>
                viewMode === 'grid'
                  ? <ContractorCard key={c._id || c.id} c={c} onView={setSelected} currentUser={currentUser} />
                  : <ContractorListItem key={c._id || c.id} c={c} onView={setSelected} currentUser={currentUser} />
              )}
              {filtered.filter(c => c.isSupplier).length === 0 && <p className="col-span-full text-center text-gray-500 text-sm py-4">No suppliers match your search</p>}
            </div>
          </div>
        </div>
      )}

      {selected && <ProfileModal c={selected} onClose={() => setSelected(null)} onToggleStatus={handleToggleStatus} currentUser={currentUser} />}
    </div>
  );
};

export default ContractorMarketplace;
