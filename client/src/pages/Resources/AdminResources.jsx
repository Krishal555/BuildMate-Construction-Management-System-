import React, { useEffect, useState } from "react";
import {
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  getMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../../services/resourceService.js";

import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";

const AdminResources = () => {
  const token = localStorage.getItem("token");

  const [activeTab, setActiveTab] = useState("companies");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [companies, setCompanies] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({ name: "" });

  // -------------------- FETCH DATA --------------------
  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [companiesRes, materialsRes, suppliersRes] = await Promise.all([
        getCompanies(token),
        getMaterials(token),
        getSuppliers(token),
      ]);

      setCompanies(Array.isArray(companiesRes.data) ? companiesRes.data : []);
      setMaterials(Array.isArray(materialsRes.data) ? materialsRes.data : []);
      setSuppliers(Array.isArray(suppliersRes.data) ? suppliersRes.data : []);
    } catch (err) {
      console.error(err);
      setError("Failed to load resources.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // -------------------- SUBMIT HANDLER --------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const name = formData.name.trim();
      if (!name) return setError("Name cannot be empty.");

      let res;
      if (activeTab === "companies") {
        if (editingItem) {
          res = await updateCompany(editingItem._id, { name }, token);
          setCompanies(companies.map(c => c._id === res.data._id ? res.data : c));
        } else {
          res = await createCompany({ name }, token);
          setCompanies([...companies, res.data]);
        }
      } else if (activeTab === "materials") {
        if (editingItem) {
          res = await updateMaterial(editingItem._id, { name }, token);
          setMaterials(materials.map(m => m._id === res.data._id ? res.data : m));
        } else {
          res = await createMaterial({ name }, token);
          setMaterials([...materials, res.data]);
        }
      } else if (activeTab === "suppliers") {
        if (editingItem) {
          res = await updateSupplier(editingItem._id, { name }, token);
          setSuppliers(suppliers.map(s => s._id === res.data._id ? res.data : s));
        } else {
          res = await createSupplier({ name }, token);
          setSuppliers([...suppliers, res.data]);
        }
      }

      setIsModalOpen(false);
      setEditingItem(null);
      setFormData({ name: "" });
    } catch (err) {
      console.error(err);
      setError(`Failed to save ${getSingular(activeTab)}.`);
    }
  };

  // -------------------- EDIT --------------------
  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({ name: item.name });
    setIsModalOpen(true);
  };

  // -------------------- DELETE --------------------
  const handleDelete = async (id) => {
    if (!window.confirm(`Are you sure you want to delete this ${getSingular(activeTab)}?`)) return;
    try {
      if (activeTab === "companies") {
        await deleteCompany(id, token);
        setCompanies(companies.filter(c => c._id !== id));
      } else if (activeTab === "materials") {
        await deleteMaterial(id, token);
        setMaterials(materials.filter(m => m._id !== id));
      } else if (activeTab === "suppliers") {
        await deleteSupplier(id, token);
        setSuppliers(suppliers.filter(s => s._id !== id));
      }
    } catch {
      setError(`Failed to delete ${getSingular(activeTab)}.`);
    }
  };

  const getActiveData = () => {
    if (activeTab === "companies") return companies;
    if (activeTab === "materials") return materials;
    if (activeTab === "suppliers") return suppliers;
    return [];
  };

  const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

  // Use proper singular labels
  const getSingular = (tab) => {
    const map = {
      companies: "Company",
      materials: "Material",
      suppliers: "Supplier",
    };
    return map[tab] || "Item";
  };

  if (loading) return <Loading message="Loading admin resources..." />;
  if (error) return <ErrorNotification message={error} onClose={() => setError("")} />;

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>

      {/* Tabs */}
      <div className="flex gap-4 mb-4">
        {["companies", "materials", "suppliers"].map(tab => (
          <button
            key={tab}
            className={`px-4 py-2 rounded-lg font-semibold text-sm sm:text-base ${
              activeTab === tab ? "btn-accent text-white" : "bg-gray-700 text-gray-200"
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {capitalize(tab)}
          </button>
        ))}
      </div>

      {/* Add Button */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="mb-4 btn btn-accent"
      >
        Add {getSingular(activeTab)}
      </button>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-700 shadow-md">
        <table className="min-w-full divide-y divide-gray-700 text-sm sm:text-base">
          <thead className="bg-card text-white uppercase text-xs sm:text-sm tracking-wide">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Name</th>
              <th className="px-4 py-3 text-left font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700 bg-background text-gray-100">
            {getActiveData().map(item => (
              <tr key={item._id} className="hover:bg-card transition-colors">
                <td className="px-4 py-3 font-medium">{capitalize(item.name)}</td>
                <td className="px-4 py-3 flex gap-2">
                  <button className="btn btn-accent bg-yellow-400 text-black" onClick={() => handleEdit(item)}>Edit</button>
                  <button className="btn btn-accent bg-red-500" onClick={() => handleDelete(item._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card p-6 rounded-lg w-full max-w-md shadow-lg">
            <h2 className="text-xl font-bold mb-4">
              {editingItem ? `Edit ${getSingular(activeTab)}` : `Add ${getSingular(activeTab)}`}
            </h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input
                type="text"
                placeholder={`${getSingular(activeTab)} Name`}
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="input-field"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setIsModalOpen(false); setEditingItem(null); setFormData({ name: "" }); }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-accent">
                  {editingItem ? "Update" : "Add"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminResources;
