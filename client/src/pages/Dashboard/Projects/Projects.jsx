import React, { useEffect, useState, useCallback } from "react";
import AppNavbar from "../../../components/navbar/AppNavbar.jsx";
import Loading from "../../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../../components/ui/notification/SuccessNotification.jsx";
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from "../../../services/dashboardService.js";
import ProjectForm from "../../Dashboard/Projects/ProjectForm.jsx";

const Projects = () => {
  const [user, setUser] = useState(undefined);
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState("");
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [opLoading, setOpLoading] = useState(false);

  // Load logged-in user
  useEffect(() => {
    const stored = localStorage.getItem("user");
    setUser(stored ? JSON.parse(stored) : null);
  }, []);

  // Fetch projects
  const fetchProjectsList = useCallback(async () => {
    setLoading(true);
    setGlobalError("");
    try {
      const token = localStorage.getItem("token");
      const data = await getProjects(token);
      if (data?.error) {
        setGlobalError(data.error);
        setProjects([]);
      } else {
        setProjects(Array.isArray(data.projects) ? data.projects : []);
      }
    } catch (err) {
      setGlobalError(err?.message || "Failed to fetch projects.");
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchProjectsList();
  }, [user, fetchProjectsList]);

  // Filter by status
  useEffect(() => {
    if (filterStatus === "all") setFilteredProjects(projects);
    else {
      const fs = filterStatus.toLowerCase();
      setFilteredProjects(projects.filter(p => (p.status || "").toLowerCase() === fs));
    }
  }, [projects, filterStatus]);

  // Create / Update Project
  const handleCreateOrUpdate = async (projectData) => {
    setOpLoading(true);
    setNotification({ message: "", type: "" });
    try {
      const token = localStorage.getItem("token");

      if (editingProject?._id) {
        const data = await updateProject(token, editingProject._id, projectData);
        if (data?.error) setNotification({ message: data.error, type: "error" });
        else {
          setNotification({ message: "Project updated successfully!", type: "success" });
          await fetchProjectsList();
          setShowForm(false);
          setEditingProject(null);
        }
      } else {
        const data = await createProject(token, projectData);
        if (data?.error) setNotification({ message: data.error, type: "error" });
        else {
          setNotification({ message: "Project created successfully!", type: "success" });
          await fetchProjectsList();
          setShowForm(false);
        }
      }
    } catch (err) {
      setNotification({ message: err?.message || "Operation failed.", type: "error" });
    } finally {
      setOpLoading(false);
    }
  };

  const handleEditClick = (project) => {
    setEditingProject(project);
    setShowForm(true);
    setSelectedProject(null);
  };

  const handleDeleteProject = async (projectId) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    setOpLoading(true);
    setNotification({ message: "", type: "" });
    try {
      const token = localStorage.getItem("token");
      const data = await deleteProject(token, projectId);
      if (data?.error) setNotification({ message: data.error, type: "error" });
      else {
        setNotification({ message: "Project deleted.", type: "success" });
        await fetchProjectsList();
        setSelectedProject(null);
      }
    } catch (err) {
      setNotification({ message: err?.message || "Failed to delete project.", type: "error" });
    } finally {
      setOpLoading(false);
    }
  };

  const clearNotification = () => setNotification({ message: "", type: "" });

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return <p className="text-center text-[#94a3b8] mt-6">You are not authorized.</p>;

  return (
    <div className="min-h-screen bg-background text-foreground font-inter animate-fadeIn">
      <main className="max-w-[1300px] mx-auto p-8">

        <header className="flex flex-col gap-6 mb-8">
          <h1 className="text-4xl font-bold text-center tracking-wide">Projects</h1>
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div className="flex gap-4">
              <button
                className="px-6 py-3 font-semibold text-[#1e293b] bg-gradient-to-br from-[#facc15] to-[#e0b300] shadow-md rounded-xl hover:from-[#eab308] hover:to-[#d4a000] transition"
                onClick={() => { setEditingProject(null); setShowForm(true); clearNotification(); }}
                disabled={opLoading}
              >
                + Create Project
              </button>

              <select
                className="px-4 py-2 bg-glass border border-borderColor rounded-xl text-foreground cursor-pointer"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All</option>
                <option value="Planned">Planned</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
                <option value="On Hold">On Hold</option>
              </select>
            </div>

            <button
              className="px-6 py-3 bg-glass border border-borderColor rounded-xl text-foreground hover:bg-[rgba(255,255,255,0.12)] transition"
              onClick={fetchProjectsList}
              disabled={loading || opLoading}
            >
              Refresh
            </button>
          </div>
        </header>

        {showForm && (
          <div className="mb-6 animate-slideUp">
            <ProjectForm
              initialData={editingProject || undefined}
              onSubmit={handleCreateOrUpdate}
              onClose={() => { setShowForm(false); setEditingProject(null); }}
              setNotification={setNotification}
              isSubmitting={opLoading}
            />
          </div>
        )}

        {loading && <Loading message="Loading projects..." />}
        {globalError && <ErrorNotification message={globalError} onClose={() => setGlobalError("")} />}
        {notification.message && notification.type === "success" &&
          <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
        }
        {notification.message && notification.type === "error" &&
          <ErrorNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
        }

        {!loading && filteredProjects.length === 0 ? (
          <p className="text-center text-[#94a3b8] text-lg mt-8">No projects found.</p>
        ) : (
          <div className="grid gap-6 grid-cols-[repeat(auto-fill,minmax(330px,1fr))] animate-fadeUp">
            {filteredProjects.map((p, index) => {
              if (!p) return null;
              const {
                _id, title, status, materialCost = 0, laborCost = 0,
                equipmentCost = 0, legalFees = 0, totalCost = 0,
                clientName, location, startDate, endDate, projectType
              } = p;

              const estimatedBudget = Number(materialCost) + Number(laborCost) + Number(equipmentCost) + Number(legalFees);

              return (
                <div
                  key={_id || index}
                  onClick={() => setSelectedProject(p)}
                  className="bg-cardBg p-6 rounded-xl border border-borderColor shadow-card backdrop-blur-md cursor-pointer transition-transform duration-300 hover:-translate-y-1.5 hover:shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                >
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-semibold">{title || "Untitled"}</h3>
                    <div className="flex gap-2">
                      {(user._id === p.user || user.role === "admin") && (
                        <>
                          <button
                            className="px-2 py-1 text-sm rounded-md text-white bg-accent hover:bg-[#1e40af] transition"
                            onClick={(e) => { e.stopPropagation(); handleEditClick(p); }}
                          >Edit</button>
                          <button
                            className="px-2 py-1 text-sm rounded-md text-white bg-red-500 hover:bg-red-600 transition"
                            onClick={(e) => { e.stopPropagation(); handleDeleteProject(_id); }}
                            disabled={opLoading}
                          >Delete</button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 text-sm">
                    <p><strong>Status:</strong> {status}</p>
                    <p><strong>Estimated Budget:</strong> NPR {estimatedBudget}</p>
                    <p><strong>Total Cost:</strong> NPR {totalCost || estimatedBudget}</p>
                    <p><strong>Client:</strong> {clientName || "N/A"}</p>
                    <p><strong>Location:</strong> {location || "N/A"}</p>
                    <p><strong>Type:</strong> {projectType || "N/A"}</p>
                    <p><strong>Start Date:</strong> {startDate ? new Date(startDate).toLocaleDateString() : "N/A"}</p>
                    <p><strong>End Date:</strong> {endDate ? new Date(endDate).toLocaleDateString() : "N/A"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
};

export default Projects;
