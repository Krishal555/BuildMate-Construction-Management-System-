import React from "react";

const RateFilterBar = ({ searchMaterial, searchSupplier, sortBy, sortOrder, onChange }) => {
  return (
    <div className="px-6 py-4 border-b border-border bg-card/70 backdrop-blur-sm flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 flex-1">
        <input
          type="text"
          name="searchMaterial"
          value={searchMaterial}
          onChange={onChange}
          placeholder="Search material..."
          className="input-text w-full"
        />
        <input
          type="text"
          name="searchSupplier"
          value={searchSupplier}
          onChange={onChange}
          placeholder="Search supplier..."
          className="input-text w-full"
        />
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold uppercase tracking-[0.24em] text-foreground-muted">Sort by</label>
          <select name="sortBy" value={sortBy} onChange={onChange} className="input-text w-full max-w-[220px]">
            <option value="materialName">Material</option>
            <option value="bestPrice">Lowest Price</option>
            <option value="supplierCount">Suppliers</option>
            <option value="updatedAt">Latest Update</option>
          </select>
          <select name="sortOrder" value={sortOrder} onChange={onChange} className="input-text w-full max-w-[140px]">
            <option value="asc">Asc</option>
            <option value="desc">Desc</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default RateFilterBar;
