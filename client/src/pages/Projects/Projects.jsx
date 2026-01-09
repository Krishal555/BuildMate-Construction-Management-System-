import React, { useEffect, useState, useCallback } from "react";
import {
  FaTimes,
  FaTrash,
  FaEdit,
  FaCheckCircle,
  FaExclamationTriangle,
  FaRegCalendarAlt,
  FaMapMarkerAlt,
  FaUserTie,
  FaBuilding,
  FaDollarSign,
  FaTasks,
  FaClipboardList,
} from "react-icons/fa";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import ProjectForm from "./ProjectForm.jsx";
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from "../../services/dashboardService.js";

const Projects = () => {
  const [user, setUser] = useState(undefined);
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [opLoading, setOpLoading] = useState(false);
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [globalError, setGlobalError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const [stats, setStats] = useState({
    total: 0,
    planned: 0,
    ongoing: 0,
    completed: 0,
    totalCost: 0,
  });

  // Load user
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
      if (data?.error) setGlobalError(data.error);
      else {
        const projectsArray = Array.isArray(data.projects) ? data.projects : [];
        setProjects(projectsArray);

        const statsData = {
          total: projectsArray.length,
          planned: projectsArray.filter(p => p.status === "Planned").length,
          ongoing: projectsArray.filter(p => p.status === "Ongoing").length,
          completed: projectsArray.filter(p => p.status === "Completed").length,
          totalCost: projectsArray.reduce((sum, p) => sum + (parseFloat(p.totalCost) || 0), 0),
        };
        setStats(statsData);
      }
    } catch (err) {
      setGlobalError(err?.message || "Failed to fetch projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchProjectsList();
  }, [user, fetchProjectsList]);

  // Filter projects
  useEffect(() => {
    let filtered = [...projects];
    if (filterStatus !== "all") filtered = filtered.filter(p => p.status === filterStatus);
    if (filterType !== "all") filtered = filtered.filter(p => p.projectType === filterType);
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.title?.toLowerCase().includes(query) ||
        p.clientName?.toLowerCase().includes(query) ||
        p.location?.toLowerCase().includes(query) ||
        p.projectManager?.toLowerCase().includes(query)
      );
    }
    setFilteredProjects(filtered);
  }, [projects, filterStatus, filterType, searchQuery]);

  // Create/Update project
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

  // Delete project
  const handleDeleteProject = async (projectId) => {
    setOpLoading(true);
    setNotification({ message: "", type: "" });
    try {
      const token = localStorage.getItem("token");
      const data = await deleteProject(token, projectId);
      if (data?.error) setNotification({ message: data.error, type: "error" });
      else {
        setNotification({ message: "Project deleted successfully", type: "success" });
        await fetchProjectsList();
        setConfirmDelete(null);
      }
    } catch (err) {
      setNotification({ message: err?.message || "Failed to delete project.", type: "error" });
    } finally {
      setOpLoading(false);
    }
  };

  // Helpers
  const formatCurrency = (amount) =>
    new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(amount);

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'planned': return 'bg-blue-500';
      case 'ongoing': return 'bg-yellow-500';
      case 'completed': return 'bg-green-500';
      case 'on hold': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'planned': return <FaRegCalendarAlt className="inline text-blue-500" />;
      case 'ongoing': return <FaExclamationTriangle className="inline text-yellow-500" />;
      case 'completed': return <FaCheckCircle className="inline text-green-500" />;
      case 'on hold': return '⏸️';
      default: return <FaClipboardList />;
    }
  };

  const clearNotification = () => setNotification({ message: "", type: "" });

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return <p className="text-center text-gray-400 mt-6">You are not authorized.</p>;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Notifications */}
        {notification.message && (notification.type === "error" ?
          <ErrorNotification message={notification.message} onClose={clearNotification} /> :
          <SuccessNotification message={notification.message} onClose={clearNotification} />
        )}
        {globalError && <ErrorNotification message={globalError} onClose={() => setGlobalError("")} />}

        {/* Header & Stats */}
        <header className="mb-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold animate-fade-in">Projects</h1>
              <p className="text-gray-400 mt-1 animate-fade-in">Manage and track all your construction projects</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => { setEditingProject(null); setShowForm(true); clearNotification(); }}
                className="px-6 py-3 rounded-xl bg-accent text-foreground font-semibold hover:brightness-110 transition-all duration-200 flex items-center gap-2"
                disabled={opLoading}
              >
                <FaEdit /> Create Project
              </button>
              <button
                onClick={fetchProjectsList}
                className="px-6 py-3 rounded-xl bg-gray-800 border border-gray-700 hover:bg-gray-700 transition-all duration-200 flex items-center gap-2"
                disabled={loading || opLoading}
              >
                🔄 Refresh
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-6">
            <div className="bg-card p-5 rounded-2xl border border-gray-700 flex flex-col items-center justify-center">
              <div className="text-3xl font-bold text-yellow-400">{stats.total}</div>
              <div className="text-sm text-gray-400">Total Projects</div>
            </div>
            <div className="bg-card p-5 rounded-2xl border border-gray-700 flex flex-col items-center justify-center">
              <div className="text-3xl font-bold text-blue-400">{stats.planned}</div>
              <div className="text-sm text-gray-400">Planned</div>
            </div>
            <div className="bg-card p-5 rounded-2xl border border-gray-700 flex flex-col items-center justify-center">
              <div className="text-3xl font-bold text-yellow-400">{stats.ongoing}</div>
              <div className="text-sm text-gray-400">Ongoing</div>
            </div>
            <div className="bg-card p-5 rounded-2xl border border-gray-700 flex flex-col items-center justify-center">
              <div className="text-3xl font-bold text-green-400">{stats.completed}</div>
              <div className="text-sm text-gray-400">Completed</div>
            </div>
          </div>
        </header>

        {/* Projects Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6">
          {loading ? (
            <Loading message="Loading projects..." />
          ) : filteredProjects.length === 0 ? (
            <div className="text-gray-400 text-center col-span-full py-10 bg-card border border-gray-700 rounded-2xl">
              No projects found.
            </div>
          ) : (
            filteredProjects.map(project => (
              <div
                key={project._id}
                className="bg-card border border-gray-700 rounded-2xl p-5 flex flex-col justify-between hover:shadow-xl hover:scale-105 transition-all cursor-pointer group"
                onClick={() => setSelectedProject(project)}
              >
                <div className="flex items-center gap-2 mb-2 text-lg">
                  {getStatusIcon(project.status)}
                  <h2 className="font-bold">{project.title}</h2>
                </div>
                <p className="text-gray-400 text-sm mb-1 truncate">{project.description}</p>
                <p className="text-gray-300 text-sm mb-1 flex items-center gap-1"><FaMapMarkerAlt /> {project.location}</p>
                <p className="text-gray-300 text-sm mb-1 flex items-center gap-1"><FaRegCalendarAlt /> {project.schedule}</p>
                <div className="flex justify-between items-center mt-4 pt-4 border-t border-white/10 text-sm text-gray-400">
                  <span>Status: <span className={`font-semibold ${getStatusColor(project.status)} text-white px-2 py-0.5 rounded-lg text-xs`}>{project.status}</span></span>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditingProject(project); setShowForm(true); clearNotification(); }}
                      className="text-blue-400 hover:underline flex items-center gap-1"
                    >
                      <FaEdit /> Edit
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setConfirmDelete(project); }}
                      className="text-red-400 hover:underline flex items-center gap-1"
                    >
                      <FaTrash /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Project Detail Popup */}
        {selectedProject && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-auto">
            <div className="bg-card rounded-3xl max-w-lg w-full p-6 relative shadow-xl animate-fade-in scale-95 flex flex-col gap-6">
              <button
                className="absolute top-4 right-4 text-gray-400 hover:text-red-400"
                onClick={() => setSelectedProject(null)}
              >
                <FaTimes size={22} />
              </button>
              
              <h2 className="text-2xl font-bold flex items-center gap-2">
                {selectedProject.title} {getStatusIcon(selectedProject.status)}
              </h2>

              <p className="text-gray-400">{selectedProject.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-gray-300 text-sm">
                {selectedProject.startDate && <p className="flex items-center gap-2"><FaRegCalendarAlt /> Start Date: {selectedProject.startDate}</p>}
                {selectedProject.endDate && <p className="flex items-center gap-2"><FaRegCalendarAlt /> End Date: {selectedProject.endDate}</p>}
                {selectedProject.location && <p className="flex items-center gap-2"><FaMapMarkerAlt /> Location: {selectedProject.location}</p>}
                {selectedProject.totalCost !== undefined && <p className="flex items-center gap-2"><FaDollarSign /> Total Cost: {formatCurrency(selectedProject.totalCost)}</p>}
                {selectedProject.budget !== undefined && <p className="flex items-center gap-2"><FaDollarSign /> Budget: {formatCurrency(selectedProject.budget)}</p>}
                {selectedProject.projectManager && <p className="flex items-center gap-2"><FaUserTie /> Project Manager: {selectedProject.projectManager}</p>}
                {selectedProject.clientName && <p className="flex items-center gap-2"><FaBuilding /> Client: {selectedProject.clientName}</p>}
                {selectedProject.projectType && <p className="flex items-center gap-2"><FaTasks /> Type: {selectedProject.projectType}</p>}
                {selectedProject.status && <p className="flex items-center gap-2">Status: <span className={`font-semibold ${getStatusColor(selectedProject.status)} text-white px-2 py-0.5 rounded-lg text-xs`}>{selectedProject.status}</span></p>}
                {selectedProject.details && <p className="flex items-start gap-2 col-span-full"><FaClipboardList /> Details: {selectedProject.details}</p>}
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Popup */}
        {confirmDelete && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-3xl max-w-sm w-full p-6 relative shadow-xl animate-fade-in scale-95 text-center">
              <FaExclamationTriangle size={40} className="mx-auto text-yellow-500 mb-4" />
              <p className="text-gray-300 mb-6">Are you sure you want to delete <strong>{confirmDelete.title}</strong>?</p>
              <div className="flex justify-center gap-4">
                <button
                  onClick={() => handleDeleteProject(confirmDelete._id)}
                  className="px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 flex items-center gap-2 justify-center"
                >
                  <FaTrash /> Yes, Delete
                </button>
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="px-4 py-2 bg-gray-700 text-white rounded-xl hover:bg-gray-600 flex items-center gap-2 justify-center"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Project Form Modal */}
        {showForm && (
          <ProjectForm
            initialData={editingProject} 
            onClose={() => { setShowForm(false); setEditingProject(null); }}
            onSubmit={handleCreateOrUpdate}
            isSubmitting={opLoading}
          />
        )}
      </main>
    </div>
  );
};

export default Projects;
