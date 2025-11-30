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

  useEffect(() => {
    const stored = localStorage.getItem("user");
    setUser(stored ? JSON.parse(stored) : null);
  }, []);

  useEffect(() => {
    if (user) fetchProjectsList();
  }, [user]);

  useEffect(() => {
    if (filterStatus === "all") {
      setFilteredProjects(projects);
    } else {
      const fs = filterStatus.toLowerCase();
      setFilteredProjects(projects.filter(p => (p.status || "").toLowerCase() === fs));
    }
  }, [projects, filterStatus]);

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
                <option value="planned">Planned</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="on-hold">On Hold</option>
              </select>
            </div>

            <div className="flex gap-4">
              <button
                className="px-6 py-3 bg-glass border border-borderColor rounded-xl text-foreground hover:bg-[rgba(255,255,255,0.12)] transition"
                onClick={fetchProjectsList}
                disabled={loading || opLoading}
              >
                Refresh
              </button>
            </div>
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
              const { _id, title="Untitled", status="Unknown", materialCost=0, laborCost=0, equipmentCost=0, legalFees=0, startDate, endDate } = p;
              const estimatedBudget = Number(materialCost) + Number(laborCost) + Number(equipmentCost) + Number(legalFees);

              return (
                <div
                  key={_id || index}
                  onClick={() => setSelectedProject(p)}
                  className="bg-cardBg p-6 rounded-xl border border-borderColor shadow-card backdrop-blur-md cursor-pointer transition-transform duration-300 hover:-translate-y-1.5 hover:shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                >
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-semibold">{title}</h3>
                    <div className="flex gap-2">
                      <button
                        className="px-2 py-1 text-sm rounded-md text-white bg-accent hover:bg-[#1e40af] transition"
                        onClick={(e) => { e.stopPropagation(); handleEditClick(p); }}
                      >Edit</button>
                      <button
                        className="px-2 py-1 text-sm rounded-md text-white bg-red-500 hover:bg-red-600 transition"
                        onClick={(e) => { e.stopPropagation(); handleDeleteProject(_id); }}
                        disabled={opLoading}
                      >Delete</button>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1">
                    <p><strong className="text-accent">Status:</strong> {status}</p>
                    <p><strong className="text-accent">Estimated Budget:</strong> NPR {estimatedBudget}</p>
                    <p><strong className="text-accent">Start:</strong> {startDate ? new Date(startDate).toLocaleDateString() : "N/A"}</p>
                    <p><strong className="text-accent">End:</strong> {endDate ? new Date(endDate).toLocaleDateString() : "N/A"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {selectedProject && (
          <div className="fixed inset-0 bg-black/65 flex justify-center items-center z-50 animate-fadeIn" onClick={() => setSelectedProject(null)}>
            <div className="bg-cardBg p-8 max-w-[650px] w-[90%] rounded-xl shadow-card border border-borderColor backdrop-blur-lg animate-slideUp" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold">{selectedProject.title || "Project Details"}</h2>
                <div className="flex gap-2">
                  <button className="px-2 py-1 text-sm rounded-md text-white bg-accent hover:bg-[#1e40af]" onClick={() => handleEditClick(selectedProject)}>Edit</button>
                  <button className="px-2 py-1 text-sm rounded-md text-white bg-red-500 hover:bg-red-600" onClick={() => handleDeleteProject(selectedProject._id)}>Delete</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                {Object.entries(selectedProject).map(([key, value]) => (
                  <p key={key}><strong className="text-yellow-400">{key.replace(/([A-Z])/g, ' $1')}:</strong> {value || "N/A"}</p>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-borderColor text-[#94a3b8]">
                <p><strong>Remarks:</strong></p>
                <p>{selectedProject.description || "No description provided."}</p>
              </div>

              <div className="mt-4 flex justify-end">
                <button className="px-6 py-3 bg-glass border border-borderColor rounded-xl text-foreground hover:bg-[rgba(255,255,255,0.1)] transition" onClick={() => setSelectedProject(null)}>Close</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Projects;
