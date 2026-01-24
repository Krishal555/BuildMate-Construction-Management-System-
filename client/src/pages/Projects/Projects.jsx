import React, { useEffect, useState, useCallback } from "react";
import { FaPlus, FaCalendarAlt, FaLayerGroup, FaMoneyBillWave, FaTrash, FaEdit, FaChevronRight, FaTimes, FaHardHat, FaClock, FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import ProjectForm from "./ProjectForm.jsx";
import { getProjects, deleteProject } from "../../services/dashboardService.js";

const Projects = () => {
  const [user, setUser] = useState(undefined);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [showForm, setShowForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [viewingProject, setViewingProject] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    setUser(storedUser ? JSON.parse(storedUser) : null);
  }, []);

  const fetchProjects = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const data = await getProjects(token);
      if (data?.error) setError(data.error);
      else setProjects(data?.projects || (Array.isArray(data) ? data : []));
    } catch (err) {
      setError("Failed to fetch projects. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleDelete = async (id) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await deleteProject(token, id);
      if (res?.error) setNotification({ message: res.error, type: "error" });
      else {
        setNotification({ message: "Project deleted successfully", type: "success" });
        await fetchProjects();
        setProjectToDelete(null);
      }
    } catch (err) {
      setNotification({ message: "Failed to delete project", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
      case "in progress": return "text-emerald-500 bg-emerald-500/10";
      case "completed": return "text-blue-500 bg-blue-500/10";
      case "planned": return "text-amber-500 bg-amber-500/10";
      default: return "text-gray-500 bg-gray-500/10";
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
      case "in progress": return <FaClock className="animate-spin-slow" />;
      case "completed": return <FaCheckCircle />;
      case "planned": return <FaCalendarAlt />;
      default: return <FaExclamationCircle />;
    }
  };

  const stats = [
    { label: "Total Projects", value: projects.length, icon: <FaLayerGroup />, color: "text-primary" },
    { label: "Revenue Budget", value: `NPR ${projects.reduce((sum, p) => sum + (p.budget || 0), 0).toLocaleString()}`, icon: <FaMoneyBillWave />, color: "text-emerald-500" },
    { label: "In Progress", value: projects.filter(p => p.status?.toLowerCase() === 'in progress' || p.status?.toLowerCase() === 'active').length, icon: <FaHardHat />, color: "text-amber-500" },
  ];

  if (user === undefined) return <Loading message="Syncing manifest..." />;
  if (user === null) return <p className="text-center text-gray-500 mt-10">Unauthorized Access</p>;

  return (
    <div className="min-h-screen bg-background text-foreground animate-fade-in font-sans">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                Projects
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
              </h1>
              <p className="text-gray-500 mt-2 text-base md:text-lg">Manage and track your construction projects</p>
            </div>
            <button
              className="btn btn-primary px-6 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base shadow-xl shadow-primary/20 flex items-center justify-center gap-2 w-full sm:w-auto"
              onClick={() => { setSelectedProject(null); setShowForm(true); }}
            >
              <FaPlus /> New Project
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {stats.map((stat, i) => (
              <div key={i} className="card p-6 border-white/5 bg-white/[0.02] flex items-center gap-4 group">
                <div className={`w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-2xl ${stat.color} group-hover:scale-110 transition-transform shadow-inner`}>
                  {stat.icon}
                </div>
                <div>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <div className="text-sm text-gray-500 font-medium">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </header>

        {error && <div className="mb-8"><ErrorNotification message={error} onClose={() => setError("")} /></div>}

        {/* Project Grid */}
        <div className="space-y-6">
          {loading && projects.length === 0 ? (
            <div className="py-20 flex justify-center"><Loading message="Retrieving data..." /></div>
          ) : projects.length === 0 ? (
            <div className="card text-center py-20 border-dashed border-white/10 bg-white/[0.01]">
              <div className="text-5xl mb-4 opacity-20">🏗️</div>
              <h2 className="text-xl font-bold text-gray-400">No Projects Found</h2>
              <p className="text-gray-500 mt-2">Create your first project to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map(project => (
                <div
                  key={project._id}
                  className="card p-0 overflow-hidden border-white/5 hover:border-primary/30 group transform transition-all hover:-translate-y-2 shadow-2xl bg-neutral-950/40"
                >
                  <div className="p-8 space-y-6">
                    <div className="flex justify-between items-start">
                      <div className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 ${getStatusColor(project.status || 'Active')}`}>
                        {getStatusIcon(project.status || 'Active')}
                        {(project.status || 'Active').toUpperCase()}
                      </div>
                      <div className="flex gap-2 lg:opacity-40 lg:group-hover:opacity-100 transition-opacity">
                        <button className="p-2 hover:bg-white/10 rounded-lg text-primary transition-all" onClick={() => { setSelectedProject(project); setShowForm(true); }}><FaEdit /></button>
                        <button className="p-2 hover:bg-white/10 rounded-lg text-rose-500 transition-all" onClick={() => setProjectToDelete(project)}><FaTrash /></button>
                      </div>
                    </div>

                    <div onClick={() => setViewingProject(project)} className="cursor-pointer">
                      <h3 className="text-2xl font-bold leading-tight group-hover:text-primary transition-colors mb-4">{project.title}</h3>
                      <p className="text-gray-500 text-sm line-clamp-2 leading-relaxed">{project.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Budget</p>
                        <p className="text-lg font-bold">NPR {project.budget?.toLocaleString()}</p>
                      </div>
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Timeline</p>
                        <p className="text-sm font-bold truncate">
                          {project.startDate ? new Date(project.startDate).toLocaleDateString() : "TBD"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="px-8 py-4 bg-white/[0.02] border-t border-white/5 flex justify-between items-center group-hover:bg-primary/5 transition-colors">
                    <span className="text-xs font-bold text-gray-500 flex items-center gap-2">
                      <FaHardHat className="text-primary/40" />
                      Managed by {project.ownerId?.name || "Me"}
                    </span>
                    <FaChevronRight className="text-primary/40 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Project Form Modal */}
        {showForm && (
          <ProjectForm
            initialData={selectedProject}
            onClose={() => { setShowForm(false); setSelectedProject(null); }}
            onSuccess={() => { setShowForm(false); setSelectedProject(null); fetchProjects(); }}
          />
        )}

        {/* Delete Confirmation */}
        {projectToDelete && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-xl z-[4000] flex items-center justify-center p-4 animate-fade-in">
            <div className="card max-w-md w-full p-10 text-center animate-scale-in border-rose-500/20 shadow-2xl">
              <div className="w-20 h-20 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto mb-8 shadow-inner">
                <FaTrash size={32} />
              </div>
              <h2 className="text-3xl font-bold mb-4">Delete Project</h2>
              <p className="text-gray-400 mb-8 leading-relaxed">
                Are you sure you want to delete <span className="text-white font-bold">"{projectToDelete.title}"</span>? All project data will be lost.
              </p>
              <div className="flex gap-4">
                <button className="btn btn-secondary flex-1 py-4 font-bold" onClick={() => setProjectToDelete(null)}>Cancel</button>
                <button className="btn bg-rose-600 hover:bg-rose-500 text-white flex-1 py-4 font-bold shadow-xl shadow-rose-600/20" onClick={() => handleDelete(projectToDelete._id)} disabled={loading}>
                  {loading ? "Deleting..." : "Delete Permanently"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Detail Modal */}
        {viewingProject && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-xl z-[4000] flex items-center justify-center p-4 animate-fade-in text-left">
            <div className="card max-w-3xl w-full p-0 overflow-hidden shadow-2xl animate-scale-in border-white/10 ring-1 ring-white/5 max-h-[90vh] flex flex-col">
              <div className="relative h-32 md:h-44 bg-gradient-to-r from-primary to-accent p-6 md:p-10 flex items-end shrink-0">
                <button onClick={() => setViewingProject(null)} className="absolute top-4 right-4 md:top-6 md:right-6 w-10 h-10 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-all z-10">
                  <FaTimes />
                </button>
                <div className="relative z-10 w-full overflow-hidden">
                  <h2 className="text-2xl md:text-4xl font-bold text-white tracking-tight mb-2 truncate">{viewingProject.title}</h2>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusColor(viewingProject.status || 'Active')}`}>
                      {(viewingProject.status || 'Active')}
                    </span>
                  </div>
                </div>
              </div>
              <div className="p-6 md:p-10 space-y-8 md:space-y-10 overflow-y-auto">
                <section>
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Project Overview</p>
                  <div className="bg-white/5 p-5 md:p-6 rounded-2xl border border-white/5 text-gray-300 leading-relaxed italic text-sm md:text-base">
                    "{viewingProject.description || "No description available for this project."}"
                  </div>
                </section>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                  <DetailItem icon={<FaCalendarAlt className="text-primary" />} label="Timeline" value={
                    <div className="space-y-1">
                      <div className="text-xs md:text-sm font-bold">Start: {viewingProject.startDate ? new Date(viewingProject.startDate).toLocaleDateString() : 'N/A'}</div>
                      <div className="text-xs md:text-sm font-bold">End: {viewingProject.endDate ? new Date(viewingProject.endDate).toLocaleDateString() : 'N/A'}</div>
                    </div>
                  } />
                  <DetailItem icon={<FaMoneyBillWave className="text-emerald-500" />} label="Financials" value={`NPR ${viewingProject.budget?.toLocaleString()}`} />
                  <DetailItem icon={<FaLayerGroup className="text-blue-500" />} label="Location" value={viewingProject.location || "Sector Assigned"} />
                  <DetailItem icon={<FaHardHat className="text-amber-500" />} label="Managed By" value={viewingProject.ownerId?.name || "Member Account"} />
                </div>
              </div>
              <div className="p-6 md:p-8 bg-white/[0.02] border-t border-white/5 flex justify-end shrink-0">
                <button onClick={() => setViewingProject(null)} className="btn btn-secondary px-8 md:px-10 py-3 md:py-4 font-bold text-xs md:text-sm w-full md:w-auto">Close Details</button>
              </div>
            </div>
          </div>
        )}

        {notification.message && (
          <>
            {notification.type === "error" ? (
              <ErrorNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
            ) : (
              <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
            )}
          </>
        )}
      </main>
    </div>
  );
};

const DetailItem = ({ icon, label, value }) => (
  <div className="flex items-start gap-4">
    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0 border border-white/5 shadow-inner">
      {icon}
    </div>
    <div>
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">{label}</p>
      <div className="text-base font-bold text-gray-200">{value}</div>
    </div>
  </div>
);

export default Projects;
