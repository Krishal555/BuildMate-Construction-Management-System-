// src/pages/Resources/GlobalResources.jsx
import React, { useEffect, useState } from "react";
import {
  getCompanies,
  getGlobalResources,
  createPrice,
  updatePrice,
  deletePrice,
  getMaterials,
} from "../../services/resourceService.js";

import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { EnvelopeIcon, PhoneIcon, UserIcon } from "@heroicons/react/24/outline";

const GlobalResources = () => {
  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  const [companies, setCompanies] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    companyId: "",
    materialId: "",
    price: "",
    location: "",
  });

  const [editingResource, setEditingResource] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  // ---------------- FETCH DATA ----------------
  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const resourcesRes = await getGlobalResources(token);
      setResources(Array.isArray(resourcesRes.data) ? resourcesRes.data : []);

      const companiesRes = await getCompanies(token);
      setCompanies(Array.isArray(companiesRes.data) ? companiesRes.data : []);

      const materialsRes = await getMaterials(token);
      setMaterials(Array.isArray(materialsRes.data) ? materialsRes.data : []);
    } catch (err) {
      console.error(err);
      setError("Failed to load resources.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ---------------- CREATE / UPDATE ----------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        companyId: form.companyId,
        materialId: form.materialId,
        price: form.price,
        location: form.location,
      };

      let res;
      if (editingResource) {
        res = await updatePrice(editingResource._id, payload, token);
        setResources(resources.map(r => r._id === res.data._id ? res.data : r));
      } else {
        payload.supplierId = user._id;
        res = await createPrice(payload, token);
        setResources([...resources, res.data]);
      }

      setForm({ companyId: "", materialId: "", price: "", location: "" });
      setEditingResource(null);
    } catch (err) {
      console.error(err);
      setError("Failed to save resource.");
    }
  };

  // ---------------- EDIT ----------------
  const handleEdit = (resource) => {
    if (resource.supplierId?._id !== user._id) return;
    setEditingResource(resource);
    setForm({
      companyId: resource.companyId?._id || "",
      materialId: resource.materialId?._id || "",
      price: resource.price || "",
      location: resource.location || "",
    });
  };

  // ---------------- DELETE ----------------
  const handleDelete = async (id) => {
    const resource = resources.find(r => r._id === id);
    if (!resource || resource.supplierId?._id !== user._id) return;
    if (!window.confirm("Are you sure you want to delete this resource?")) return;

    try {
      await deletePrice(id, token);
      setResources(resources.filter(r => r._id !== id));
    } catch {
      setError("Failed to delete resource.");
    }
  };

  if (loading) return <Loading message="Loading resources..." />;
  if (error) return <ErrorNotification message={error} onClose={() => setError("")} />;

  return (
    <div className="p-6 min-h-screen bg-background text-foreground font-inter">
      <h1 className="text-3xl font-bold mb-6">Global Resources</h1>

      {/* Supplier Form */}
      {user?.role === "supplier" && (
        <form onSubmit={handleSubmit} className="mb-8 max-w-md flex flex-col gap-4 bg-gray-800 p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-bold mb-4">Add / Edit Resource</h2>

          <select
            value={form.companyId}
            onChange={e => setForm({ ...form, companyId: e.target.value })}
            className="input-field"
            required
          >
            <option value="">Select Company</option>
            {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>

          <select
            value={form.materialId}
            onChange={e => setForm({ ...form, materialId: e.target.value })}
            className="input-field"
            required
          >
            <option value="">Select Material</option>
            {materials.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}
          </select>

          <input
            type="number"
            placeholder="Price"
            value={form.price}
            onChange={e => setForm({ ...form, price: e.target.value })}
            className="input-field"
            required
          />
          <input
            type="text"
            placeholder="Location"
            value={form.location}
            onChange={e => setForm({ ...form, location: e.target.value })}
            className="input-field"
            required
          />

          <button type="submit" className="btn btn-accent">
            {editingResource ? "Update" : "Add"} Resource
          </button>
        </form>
      )}

      {/* Resources Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-700 shadow-md">
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-800 text-white">
            <tr>
              <th className="px-4 py-2 text-left">Supplier</th>
              <th className="px-4 py-2 text-left">Company</th>
              <th className="px-4 py-2 text-left">Material</th>
              <th className="px-4 py-2 text-left">Price</th>
              <th className="px-4 py-2 text-left">Location</th>
              {user?.role === "supplier" && <th className="px-4 py-2">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700 bg-gray-900 text-gray-100">
            {resources.map(r => (
              <tr key={r._id} className="hover:bg-gray-800 transition-colors">
                <td
                  className="px-4 py-2 cursor-pointer font-medium hover:text-blue-400"
                  onClick={() => setSelectedSupplier(r.supplierId)}
                >
                  {r.supplierId?.name}
                </td>
                <td className="px-4 py-2">{r.companyId?.name}</td>
                <td className="px-4 py-2">{r.materialId?.name}</td>
                <td className="px-4 py-2">{r.price}</td>
                <td className="px-4 py-2">{r.location}</td>
                {user?.role === "supplier" && (
                  <td className="px-4 py-2 flex gap-2">
                    {r.supplierId?._id === user._id && (
                      <>
                        <button className="btn-accent bg-yellow-400 text-black" onClick={() => handleEdit(r)}>Edit</button>
                        <button className="btn-accent bg-red-500" onClick={() => handleDelete(r._id)}>Delete</button>
                      </>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Supplier Details Modal */}
      {selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4 overflow-auto">
          <div className="bg-gray-900 text-gray-100 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Supplier Details</h2>
              <button
                className="text-gray-400 hover:text-red-500 transition text-xl font-bold"
                onClick={() => setSelectedSupplier(null)}
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <UserIcon className="w-6 h-6 text-blue-400" />
                <div>
                  <p className="text-sm text-gray-400">Name</p>
                  <p className="text-lg font-semibold">{selectedSupplier.name}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <EnvelopeIcon className="w-6 h-6 text-green-400" />
                <div>
                  <p className="text-sm text-gray-400">Email</p>
                  <p className="text-lg font-semibold">{selectedSupplier.email || "N/A"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <PhoneIcon className="w-6 h-6 text-yellow-400" />
                <div>
                  <p className="text-sm text-gray-400">Phone</p>
                  <p className="text-lg font-semibold">{selectedSupplier.phone || "N/A"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <UserIcon className="w-6 h-6 text-purple-400" />
                <div>
                  <p className="text-sm text-gray-400">Role</p>
                  <p className="text-lg font-semibold">{selectedSupplier.role || "Supplier"}</p>
                </div>
              </div>
            </div>

            {/* Call & Message Buttons */}
            <div className="mt-6 flex gap-4 justify-center">
              <a
                href={`tel:${selectedSupplier.phone}`}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg font-semibold transition"
              >
                Call
              </a>
              <a
                href={`mailto:${selectedSupplier.email}`}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold transition"
              >
                Message
              </a>
            </div>

            <div className="mt-6 flex justify-center">
              <button
                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 font-semibold transition"
                onClick={() => setSelectedSupplier(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default GlobalResources;
