const fs = require('fs');
const path = 'GlobalResources.jsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const formStart = content.indexOf('              <form onSubmit={handleSubmitListing} className="p-5 space-y-5">');
const formEnd = content.indexOf('              </form>', formStart) + '              </form>'.length;

if (formStart === -1) {
  console.log('ERROR: form not found');
  process.exit(1);
}

const newForm = `              <form onSubmit={handleSubmitListing} className="p-5 space-y-5">
                {/* Global Catalog Material Picker */}
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Material *</label>
                  {materials.length === 0 ? (
                    <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs leading-relaxed">
                      No global materials yet. The admin must add materials to the catalog before suppliers can list prices.
                    </div>
                  ) : (
                    <select required value={form.materialId} onChange={e => setForm({ ...form, materialId: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm">
                      <option value="">Select a material from catalog</option>
                      {materials.map(m => <option key={m._id} value={m._id}>{m.name}{m.code ? \` (\${m.code})\` : ""} \u2014 {m.category} / {m.unit}</option>)}
                    </select>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Price (NPR) *</label>
                    <input required type="number" min="1" step="1" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm" placeholder="Price per unit" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Location *</label>
                    <input required type="text" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm" placeholder="e.g. Kathmandu" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-2">Availability</label>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setForm({ ...form, availability: true })} className={\`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all \${form.availability === true ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" : "bg-foreground/5 text-foreground-muted border-border"}\`}>In Stock</button>
                    <button type="button" onClick={() => setForm({ ...form, availability: false })} className={\`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all \${form.availability === false ? "bg-rose-500/20 text-rose-400 border-rose-500/40" : "bg-foreground/5 text-foreground-muted border-border"}\`}>Out of Stock</button>
                  </div>
                </div>
                <div className="flex gap-3 pt-3">
                  <button type="button" onClick={() => setShowFormModal(false)} className="btn btn-secondary flex-1 py-2.5 text-sm font-medium">Cancel</button>
                  <button type="submit" disabled={materials.length === 0} className="btn btn-primary flex-1 py-2.5 text-sm font-medium disabled:opacity-40">{editingResource ? "Update Listing" : "Publish Listing"}</button>
                </div>
              </form>`;

content = content.slice(0, formStart) + newForm + content.slice(formEnd);

// Also fix the modal header title
content = content.replace(
  '{editingResource ? "Update Listing" : "New Listing"}',
  '{editingResource ? "Update Listing" : "Add Price to Marketplace"}'
);
content = content.replace(
  'Add your offer to the marketplace',
  '{editingResource ? "Update your offer" : "Pick from the global catalog and set your price"}'
);

fs.writeFileSync(path, content, 'utf8');
console.log('SUCCESS: formStart=' + formStart + ' formEnd=' + formEnd);
