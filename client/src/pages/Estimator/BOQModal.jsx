import React, { useState } from 'react';
import { X, Download, Package, ChevronDown, ChevronRight } from 'lucide-react';
import { formatNPR } from '../../services/estimatorService.js';

const CATS = [
  { key: 'structure',   label: 'Structural Works (RCC, Foundation)',  color: 'text-primary' },
  { key: 'brickwork',   label: 'Masonry & Brickwork',                 color: 'text-red-500' },
  { key: 'plastering',  label: 'Plastering Works',                    color: 'text-amber-500' },
  { key: 'finishing',   label: 'Finishing (Tiles, Paint)',             color: 'text-violet-500' },
  { key: 'labour',      label: 'Labour & Manpower',                   color: 'text-emerald-500' },
];

const BOQModal = ({ estimate, onClose }) => {
  const [exp, setExp] = useState({ structure: true, brickwork: true, plastering: false, finishing: false, labour: false });
  const allItems = Object.values(estimate.boq).flat();
  const subtotal = allItems.reduce((s, i) => s + i.amount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-card border border-border rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-modal">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
          <div>
            <p className="data-label flex items-center gap-1.5 mb-1"><Package size={11}/> Bill of Quantities</p>
            <h2 className="text-xl font-black text-foreground">Auto-Generated BOQ</h2>
            <p className="text-foreground-muted text-xs mt-0.5">
              {Math.round(estimate.areas.totalBuiltUpSqFt).toLocaleString()} sq.ft. •&nbsp;
              {estimate.inputs.region?.name} •&nbsp;
              {estimate.inputs.quality?.name} quality
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="btn btn-secondary flex items-center gap-2 text-xs"><Download size={14}/> PDF</button>
            <button onClick={onClose} className="p-2 rounded-xl text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all"><X size={18}/></button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Info bar */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              ['Project Type', estimate.inputs.buildingUse?.name],
              ['Location', estimate.inputs.region?.name],
              ['Grade', estimate.inputs.quality?.name],
            ].map(([l,v]) => (
              <div key={l} className="card py-3 px-4">
                <p className="data-label mb-0.5">{l}</p>
                <p className="text-foreground font-bold text-sm">{v}</p>
              </div>
            ))}
          </div>

          {/* Table */}
          <div className="border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-foreground/3 border-b border-border">
                  {['Item Description','Unit','Qty','Rate (NPR)','Amount (NPR)'].map(h => (
                    <th key={h} className={`py-3 px-4 text-xs font-black text-foreground-muted uppercase tracking-wider ${h === 'Item Description' ? 'text-left' : 'text-right'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CATS.map(cat => {
                  const items = estimate.boq[cat.key] || [];
                  const catTotal = items.reduce((s,i) => s + i.amount, 0);
                  return (
                    <React.Fragment key={cat.key}>
                      <tr className="border-y border-border bg-foreground/2 cursor-pointer" onClick={() => setExp(p => ({ ...p, [cat.key]: !p[cat.key] }))}>
                        <td colSpan={4} className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-foreground-muted">{exp[cat.key] ? <ChevronDown size={13}/> : <ChevronRight size={13}/>}</span>
                            <span className={`font-black text-xs uppercase tracking-wider ${cat.color}`}>{cat.label}</span>
                            <span className="text-xs text-foreground-muted">({items.length})</span>
                          </div>
                        </td>
                        <td className={`py-3 px-4 text-right font-black ${cat.color}`}>{catTotal.toLocaleString()}</td>
                      </tr>
                      {exp[cat.key] && items.map((item) => (
                        <tr key={item.item + item.unit} className="border-b border-border hover:bg-foreground/2 transition-colors">
                          <td className="py-2.5 px-4 text-foreground-muted pl-10">{item.item}</td>
                          <td className="py-2.5 px-3 text-right text-foreground-muted text-xs">{item.unit}</td>
                          <td className="py-2.5 px-3 text-right text-foreground font-semibold">{item.qty?.toLocaleString()}</td>
                          <td className="py-2.5 px-3 text-right text-foreground-muted">{item.rate?.toLocaleString()}</td>
                          <td className="py-2.5 px-4 text-right text-emerald-600 dark:text-emerald-400 font-bold">{item.amount?.toLocaleString()}</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  );
                })}
                {/* Totals */}
                <tr className="border-t-2 border-border bg-foreground/3">
                  <td colSpan={4} className="py-3 px-4 font-bold text-foreground">Sub-Total (Before Overhead)</td>
                  <td className="py-3 px-4 text-right font-bold text-foreground">{subtotal.toLocaleString()}</td>
                </tr>
                {[
                  ['+ Overhead & Engineering (8%)', estimate.costs.overhead, 'text-amber-600 dark:text-amber-400'],
                  ['+ Contingency Buffer (5%)', estimate.costs.contingency, 'text-red-500'],
                  ["+ Contractor's Profit (7%)", estimate.costs.profit, 'text-blue-500'],
                  ['+ VAT @ 13%', estimate.costs.vat, 'text-violet-500'],
                ].map(([l,v,c]) => (
                  <tr key={l} className="border-b border-border">
                    <td colSpan={4} className="py-2.5 px-4 text-foreground-muted">{l}</td>
                    <td className={`py-2.5 px-4 text-right font-semibold ${c}`}>{formatNPR(v)}</td>
                  </tr>
                ))}
                <tr className="bg-primary/5">
                  <td colSpan={4} className="py-4 px-4 font-black text-primary text-base uppercase tracking-wide">Grand Total (Inc. VAT)</td>
                  <td className="py-4 px-4 text-right font-black text-primary text-base">{formatNPR(estimate.costs.grandTotal)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-foreground-muted/60 text-center mt-3">
            * Based on Nepal DOR/DUDBC Schedule of Rates 2024–25. Actual quantities may vary ±10–15%.
          </p>
        </div>
      </div>
    </div>
  );
};

export default BOQModal;
