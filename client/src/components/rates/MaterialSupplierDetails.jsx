import React from "react";

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const MaterialSupplierDetails = ({ providers, bestPrice }) => {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {providers.map((provider) => (
        <div key={provider._id} className={`rounded-3xl border p-4 ${provider.price === bestPrice ? "border-emerald-400/40 bg-emerald-50/80" : "border-border bg-card"}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-foreground truncate">{provider.supplierName || "Unnamed Supplier"}</p>
              <p className="text-xs text-foreground-muted truncate">{provider.companyName || provider.location || "Marketplace listing"}</p>
            </div>
            <span className={`text-sm font-bold ${provider.price === bestPrice ? "text-emerald-600" : "text-foreground"}`}>
              NPR {Number(provider.price).toLocaleString()}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]">
            <span className={`rounded-full px-2.5 py-1 ${provider.availability ? "bg-emerald-500/10 text-emerald-700" : "bg-rose-500/10 text-rose-700"}`}>
              {provider.availability ? "Available" : "Unavailable"}
            </span>
            <span className="rounded-full bg-foreground/5 text-foreground-muted px-2.5 py-1">
              {formatDate(provider.updatedAt)}
            </span>
            <span className="rounded-full bg-foreground/5 text-foreground-muted px-2.5 py-1">
              Unit: {provider.unit || "N/A"}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default MaterialSupplierDetails;
