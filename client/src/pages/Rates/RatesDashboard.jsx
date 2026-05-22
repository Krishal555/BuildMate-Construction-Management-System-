import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Database,
  Edit3,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  MapPin,
  Package,
  Users,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { NEPAL_REGIONS } from '../../services/estimatorService.js';
import { fetchMarketplaceRateGroups } from '../../services/rateService.js';
import RateFilterBar from '../../components/rates/RateFilterBar.jsx';
import MaterialSupplierDetails from '../../components/rates/MaterialSupplierDetails.jsx';
import { useSocket } from '../../context/SocketContext.jsx';

const formatNPR = (value) => {
  const amount = Number(value);
  if (Number.isNaN(amount)) return '-';
  return `NPR ${amount.toLocaleString()}`;
};

const RatesDashboard = () => {
  const [marketRates, setMarketRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');
  const [searchMaterial, setSearchMaterial] = useState('');
  const [searchSupplier, setSearchSupplier] = useState('');
  const [sortBy, setSortBy] = useState('materialName');
  const [sortOrder, setSortOrder] = useState('asc');
  const [expandedMaterials, setExpandedMaterials] = useState([]);
  const socket = useSocket();

  const getBestProvider = (providers) => {
    if (!providers || providers.length === 0) return null;
    return providers.reduce((best, provider) => {
      const price = Number(provider.price) || 0;
      const currentBest = Number(best.price) || Infinity;
      return price < currentBest ? provider : best;
    }, providers[0]);
  };

  const fetchRates = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentication token missing');
      const response = await fetchMarketplaceRateGroups(token);
      const grouped = response?.success ? response.grouped : response?.grouped || response?.data || [];
      setMarketRates(Array.isArray(grouped) ? grouped.map((item) => ({
        ...item,
        providers: item.providers || [],
      })) : []);
    } catch (fetchError) {
      console.error('Failed to fetch marketplace rates', fetchError);
      setError(fetchError?.message || 'Failed to load market rates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  useEffect(() => {
    if (!socket) return;

    const handleMarketRateUpdate = () => {
      fetchRates();
    };

    socket.on('marketRateUpdated', handleMarketRateUpdate);
    return () => socket.off('marketRateUpdated', handleMarketRateUpdate);
  }, [socket, fetchRates]);

  const allProviders = useMemo(
    () => marketRates.flatMap((group) => group.providers || []),
    [marketRates]
  );

  const filteredRates = useMemo(() => {
    const materialTerm = searchMaterial.trim().toLowerCase();
    const supplierTerm = searchSupplier.trim().toLowerCase();

    return marketRates
      .filter((item) => {
        const matchCategory = category === 'All' || item.materialCategory === category;
        const matchMaterial = !materialTerm || item.materialName.toLowerCase().includes(materialTerm);
        const matchSupplier = !supplierTerm || item.providers.some((provider) => {
          const supplierName = String(provider.supplierName || '').toLowerCase();
          const companyName = String(provider.companyName || '').toLowerCase();
          return supplierName.includes(supplierTerm) || companyName.includes(supplierTerm);
        });
        return matchCategory && matchMaterial && matchSupplier;
      })
      .map((item) => {
        const bestProvider = getBestProvider(item.providers);
        const latestUpdated = item.providers.reduce((latest, provider) => {
          const providerDate = new Date(provider.updatedAt || provider.createdAt || null);
          return providerDate > latest ? providerDate : latest;
        }, new Date(0));

        return {
          ...item,
          bestProvider,
          bestPrice: bestProvider ? Number(bestProvider.price) : 0,
          latestUpdatedAt: latestUpdated.getTime() === 0 ? '' : latestUpdated.toISOString(),
        };
      });
  }, [marketRates, searchMaterial, searchSupplier]);

  const sortedRates = useMemo(() => {
    const sorted = [...filteredRates];
    sorted.sort((a, b) => {
      let diff = 0;
      switch (sortBy) {
        case 'bestPrice':
          diff = Number(a.bestPrice) - Number(b.bestPrice);
          break;
        case 'supplierCount':
          diff = (a.providers?.length || 0) - (b.providers?.length || 0);
          break;
        case 'updatedAt':
          diff = new Date(a.latestUpdatedAt) - new Date(b.latestUpdatedAt);
          break;
        default:
          diff = a.materialName.localeCompare(b.materialName);
      }
      return sortOrder === 'asc' ? diff : -diff;
    });
    return sorted;
  }, [filteredRates, sortBy, sortOrder]);

  const materialCount = sortedRates.length;
  const supplierCount = new Set(allProviders.map((provider) => provider.supplierName || provider.companyName)).size;
  const averageBestPrice = materialCount
    ? Math.round(sortedRates.reduce((sum, item) => sum + Number(item.bestPrice || 0), 0) / materialCount)
    : 0;
  const cheapestOffer = sortedRates.reduce((best, item) => {
    if (!item.bestPrice) return best;
    return best === null || item.bestPrice < best ? item.bestPrice : best;
  }, null);

  const toggleExpanded = (materialId) => {
    setExpandedMaterials((prev) =>
      prev.includes(materialId)
        ? prev.filter((id) => id !== materialId)
        : [...prev, materialId]
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-start justify-between mb-8">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Database size={12} /> Nepal Rate System</p>
          <h1 className="text-3xl font-black text-foreground">Dynamic Rate Management</h1>
          <p className="text-foreground-muted mt-1 text-sm">Supplier price comparisons and live material market rates are driven from the backend marketplace feed.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchRates}
            className="btn btn-secondary flex items-center gap-2 text-xs"
          >
            <RefreshCw size={13} /> Refresh Data
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" /></div>
      ) : error ? (
        <div className="card border border-rose-300 bg-rose-50 text-rose-700 p-6 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <AlertTriangle className="text-rose-600" size={18} />
            <p className="font-semibold">Unable to load marketplace rates.</p>
          </div>
          <p className="text-sm">{error}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Material Items', value: materialCount, color: 'text-primary', icon: <Package size={18} /> },
            { label: 'Supplier Listings', value: supplierCount, color: 'text-blue-600 dark:text-blue-400', icon: <Users size={18} /> },
            { label: 'Cheapest Offer', value: cheapestOffer !== null ? formatNPR(cheapestOffer) : '-', color: 'text-amber-500', icon: <TrendingDown size={18} /> },
            { label: 'Avg Lowest Price', value: formatNPR(averageBestPrice), color: 'text-emerald-600 dark:text-emerald-400', icon: <TrendingUp size={18} /> },
          ].map((stat) => (
            <div key={stat.label} className="card">
              <div className={`mb-2 ${stat.color}`}>{stat.icon}</div>
              <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
              <p className="text-foreground-muted text-xs mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 card p-0 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <h2 className="font-bold text-foreground flex items-center gap-2"><Database size={15} className="text-primary" /> Rate Schedule</h2>
            <div className="tab-bar border border-border/50 bg-card/50 backdrop-blur-sm">
              {['All', 'material', 'labour'].map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`tab-item capitalize ${category === c ? 'active' : ''}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <RateFilterBar
            searchMaterial={searchMaterial}
            searchSupplier={searchSupplier}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onChange={(event) => {
              const { name, value } = event.target;
              if (name === 'searchMaterial') setSearchMaterial(value);
              if (name === 'searchSupplier') setSearchSupplier(value);
              if (name === 'sortBy') setSortBy(value);
              if (name === 'sortOrder') setSortOrder(value);
            }}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-foreground/3">
                  {['Material', 'Unit', 'Lowest Price', 'Supplier Range', 'Latest Update', 'Details'].map((h, i) => (
                    <th
                      key={h}
                      className={`py-3 ${i === 0 ? 'px-6 text-left' : 'px-3 text-center'} text-xs font-black text-foreground-muted uppercase tracking-wider`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedRates.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-foreground-muted">No marketplace rates match the current filters.</td>
                  </tr>
                ) : (
                  sortedRates.map((item) => {
                    const isExpanded = expandedMaterials.includes(item._id);
                    const providerCount = item.providers.length;
                    const availableCount = item.providers.filter((provider) => provider.availability).length;
                    const priceRange = item.providers.reduce((acc, provider) => {
                      const price = Number(provider.price) || 0;
                      return {
                        min: Math.min(acc.min, price),
                        max: Math.max(acc.max, price),
                      };
                    }, { min: Infinity, max: 0 });

                    return (
                      <React.Fragment key={item._id || item.materialName}>
                        <tr className="border-b border-border hover:bg-foreground/2 transition-colors group">
                          <td className="py-3 px-6">
                            <p className="text-foreground font-semibold">{item.materialName}</p>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary/15 text-primary">material</span>
                          </td>
                          <td className="py-3 px-3 text-center text-foreground-muted text-xs">{item.materialUnit || 'N/A'}</td>
                          <td className="py-3 px-3 text-center font-bold text-foreground">{formatNPR(item.bestPrice)}</td>
                          <td className="py-3 px-3 text-center text-foreground-muted text-xs">
                            {priceRange.min === Infinity ? 'No offers' : `NPR ${priceRange.min.toLocaleString()} - ${priceRange.max.toLocaleString()}`}
                            <div className="text-[10px] mt-1 text-foreground-muted">
                              {availableCount}/{providerCount} available
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center text-foreground-muted text-xs">{item.latestUpdatedAt ? new Date(item.latestUpdatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
                          <td className="py-3 px-3 text-center">
                            <button
                              onClick={() => toggleExpanded(item._id)}
                              className="p-1.5 rounded-lg text-foreground-muted hover:text-primary hover:bg-primary/10 transition-all opacity-0 group-hover:opacity-100"
                              aria-label="Toggle supplier details"
                            >
                              <Edit3 size={12} />
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-foreground/5">
                            <td colSpan={6} className="px-6 py-4">
                              <MaterialSupplierDetails
                                providers={item.providers.map((provider) => ({
                                  ...provider,
                                  unit: item.materialUnit,
                                }))}
                                bestPrice={item.bestPrice}
                              />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card">
            <h3 className="font-bold text-foreground text-sm mb-4 flex items-center gap-2"><MapPin size={14} className="text-primary" /> Regional Multipliers</h3>
            <div className="space-y-3">
              {NEPAL_REGIONS.map((region) => (
                <div key={region.id}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-foreground-muted text-xs font-semibold">{region.name}</span>
                    <span className={`text-xs font-bold ${region.multiplier > 1.1 ? 'text-red-500' : region.multiplier > 1 ? 'text-amber-500' : region.multiplier > 0.9 ? 'text-foreground-muted' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {region.multiplier.toFixed(2)}x
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-foreground/10 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${region.multiplier > 1.1 ? 'bg-red-500' : region.multiplier > 1 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${(region.multiplier / 1.4) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="font-bold text-foreground text-sm mb-3 flex items-center gap-2"><Info size={14} className="text-blue-500" /> Rate Sources</h3>
            <div className="space-y-2.5 text-xs text-foreground-muted">
              {[
                ['Material Rates', 'Nepal Trade & Export Promotion Centre, 2024–25'],
                ['Labour Rates', 'Dept. of Labour, Nepal — 2024'],
                ['Regional Data', 'DUDBC District Rate Analysis, 2024'],
                ['VAT Rate', 'Nepal IRD — 13%'],
              ].map(([label, source]) => (
                <div key={label} className="border-b border-border pb-2 last:border-0">
                  <p className="font-semibold text-foreground">{label}</p>
                  <p>{source}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-300">Marketplace supplier prices are refreshed from backend listings. Expand each item to compare supplier offers, availability and update history.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RatesDashboard;
