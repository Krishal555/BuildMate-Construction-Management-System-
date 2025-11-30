import React, { useEffect, useState } from "react";
import AppNavbar from "../../../components/navbar/AppNavbar.jsx";
import Loading from "../../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../../components/ui/notification/ErrorNotification.jsx";
import {
  getMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
} from "../../../services/materialService.js";

const Materials = () => {
  const [user, setUser] = useState(undefined);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [newMaterial, setNewMaterial] = useState({ name: "", code: "", unit: "" });
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Authentication check
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    setUser(storedUser || null);
  }, []);

  // Fetch materials
  const fetchMaterials = async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    const token = localStorage.getItem("token");
    const data = await getMaterials(token);
    if (data.error) setError(data.error);
    else setMaterials(data.materials);
    setLoading(false);
  };

  useEffect(() => {
    fetchMaterials();
  }, [user]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null)
    return <p className="text-red-500 text-center mt-10">You are not authorized.</p>;

  // CRUD Handlers
  const handleCreate = async () => {
    if (!newMaterial.name.trim()) return alert("Material name is required.");
    setIsSubmitting(true);
    const token = localStorage.getItem("token");
    const data = await createMaterial(token, newMaterial);
    if (data.error) setError(data.error);
    else {
      setMaterials((prev) => [...prev, data]);
      setNewMaterial({ name: "", code: "", unit: "" });
    }
    setIsSubmitting(false);
  };

  const handleEdit = (mat) => {
    setEditingId(mat._id);
    setNewMaterial({ name: mat.name, code: mat.code || "", unit: mat.unit || "" });
  };

  const handleUpdate = async () => {
    if (!newMaterial.name.trim()) return alert("Material name is required.");
    setIsSubmitting(true);
    const token = localStorage.getItem("token");
    const data = await updateMaterial(token, editingId, newMaterial);
    if (data.error) setError(data.error);
    else {
      setMaterials((prev) => prev.map((mat) => (mat._id === editingId ? data : mat)));
      setEditingId(null);
      setNewMaterial({ name: "", code: "", unit: "" });
    }
    setIsSubmitting(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this material?")) return;
    const token = localStorage.getItem("token");
    const data = await deleteMaterial(token, id);
    if (data.error) setError(data.error);
    else setMaterials((prev) => prev.filter((mat) => mat._id !== id));
  };

  const filteredMaterials = materials.filter((mat) =>
    mat.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background text-foreground font-inter">

      <main className="max-w-7xl mx-auto px-6 py-28">
        <h1 className="text-4xl font-extrabold mb-8 text-center">Materials</h1>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        {loading ? (
          <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-44 bg-cardBg rounded-xl animate-pulse shadow-card" />
            ))}
          </div>
        ) : (
          <>
            {/* Search */}
            <div className="mb-6 max-w-md mx-auto">
              <input
                type="text"
                placeholder="Search materials..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-3 rounded-xl border border-borderColor bg-glass text-foreground focus:outline-none focus:ring-2 focus:ring-accent transition"
              />
            </div>

            {/* Add/Edit Form */}
            <div className="grid gap-4 mb-8 md:grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
              <div className="bg-cardBg p-6 rounded-xl shadow-card flex flex-col md:flex-row gap-4 items-center animate-fadeIn hover:shadow-[0_8px_32px_rgba(0,0,0,0.3)] transition">
                <input
                  type="text"
                  placeholder="Material Name"
                  value={newMaterial.name}
                  onChange={(e) => setNewMaterial({ ...newMaterial, name: e.target.value })}
                  className="flex-1 p-3 rounded-xl bg-glass border border-borderColor text-foreground"
                />
                <input
                  type="text"
                  placeholder="Code"
                  value={newMaterial.code}
                  onChange={(e) => setNewMaterial({ ...newMaterial, code: e.target.value })}
                  className="flex-1 p-3 rounded-xl bg-glass border border-borderColor text-foreground"
                />
                <input
                  type="text"
                  placeholder="Unit"
                  value={newMaterial.unit}
                  onChange={(e) => setNewMaterial({ ...newMaterial, unit: e.target.value })}
                  className="flex-1 p-3 rounded-xl bg-glass border border-borderColor text-foreground"
                />
                {editingId ? (
                  <>
                    <button
                      onClick={handleUpdate}
                      disabled={isSubmitting}
                      className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-xl font-semibold transition"
                    >
                      {isSubmitting ? "Updating..." : "Update"}
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setNewMaterial({ name: "", code: "", unit: "" });
                      }}
                      className="bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded-xl font-semibold transition"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleCreate}
                    disabled={isSubmitting}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-semibold transition"
                  >
                    {isSubmitting ? "Adding..." : "Add"}
                  </button>
                )}
              </div>
            </div>

            {/* Materials List */}
            {filteredMaterials.length === 0 ? (
              <p className="text-gray-400 text-center mt-6">No materials found.</p>
            ) : (
              <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
                {filteredMaterials.map((mat) => (
                  <div
                    key={mat._id}
                    className="bg-cardBg p-6 rounded-xl shadow-card flex flex-col gap-3 items-center text-center animate-fadeIn hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(0,0,0,0.35)] transition"
                  >
                    <h3 className="text-xl font-semibold">{mat.name}</h3>
                    <p className="text-gray-400 text-sm">
                      <span className="font-medium">Code:</span> {mat.code || "N/A"} <br />
                      <span className="font-medium">Unit:</span> {mat.unit || "N/A"}
                    </p>
                    <div className="flex gap-3 mt-2">
                      <button
                        onClick={() => handleEdit(mat)}
                        className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded-xl font-medium transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(mat._id)}
                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-xl font-medium transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Materials;
