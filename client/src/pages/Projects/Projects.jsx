import React, { useEffect, useState, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { FaPlus, FaCalendarAlt, FaLayerGroup, FaMoneyBillWave, FaTrash, FaEdit, FaChevronRight, FaTimes, FaHardHat, FaClock, FaCheckCircle, FaExclamationCircle, FaKey } from "react-icons/fa";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import ProjectForm from "./ProjectForm.jsx";
import { getProjects, deleteProject, joinProjectByCode } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { Construction } from "lucide-react";

const Projects = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [showForm, setShowForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState("");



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

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!joinCode) return;
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await joinProjectByCode(token, joinCode);
      if (res.success) {
        setNotification({ message: res.message, type: "success" });
        setShowJoinModal(false);
        setJoinCode("");
        fetchProjects();
      } else {
        setNotification({ message: res.message || "Invalid code", type: "error" });
      }
    } catch (err) {
      setNotification({ message: err.message || "Failed to join project", type: "error" });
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
      default: return "text-foreground-muted bg-white/5";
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

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized Access</p>;

  return (
    <div className="animate-fade-in">
      <main className="max-w-7xl mx-auto py-4">

        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                Projects
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
              </h1>
              <p className="text-foreground-muted mt-2 text-base md:text-lg">
                {user?.role === 'client' ? "Monitor project progress and analytics" : "Manage and track your construction projects"}
              </p>
            </div>
            {user?.role !== 'client' && (
              <div className="flex gap-4 w-full sm:w-auto">
                <button
                  className="btn btn-secondary px-6 py-3.5 sm:py-4 text-sm shadow-xl flex items-center justify-center gap-2 flex-1 sm:flex-initial"
                  onClick={() => setShowJoinModal(true)}
                >
                  <FaKey /> Join Project
                </button>
                <button
                  className="btn btn-primary px-6 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base shadow-xl shadow-primary/20 flex items-center justify-center gap-2 flex-1 sm:flex-initial"
                  onClick={() => { setSelectedProject(null); setShowForm(true); }}
                >
                  <FaPlus /> New Project
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {stats.map((stat, i) => (
              <div key={i} className="card p-6 border-white/5 bg-white/[0.02] flex items-center gap-4 group">
                <div className={`w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-2xl ${stat.color} group-hover:scale-110 transition-transform shadow-inner`}>
                  {stat.icon}
                </div>
                <div>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <div className="text-sm text-foreground-muted font-medium">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </header>

        {error && <div className="mb-8"><ErrorNotification message={error} onClose={() => setError("")} /></div>}
        {loading && <Loading message="Processing..." />}

        {/* Project Grid */}
        <div className="space-y-6">
          {projects.length === 0 && !loading ? (
            <div className="card text-center py-20 border-dashed border-white/10 bg-white/[0.01] flex flex-col items-center justify-center">
              <div className="mb-4 opacity-20 text-primary">
                <Construction size={64} />
              </div>
              <h2 className="text-xl font-bold text-gray-400">No Projects Found</h2>
              <p className="text-foreground-muted mt-2">Create your first project to get started</p>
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
                      {user?.role !== 'client' && (
                        <div className="flex gap-2 lg:opacity-40 lg:group-hover:opacity-100 transition-opacity">
                            <button className="p-2 hover:bg-white/10 rounded-lg text-primary transition-all" onClick={() => { setSelectedProject(project); setShowForm(true); }}><FaEdit /></button>
                            <button className="p-2 hover:bg-white/10 rounded-lg text-rose-500 transition-all" onClick={() => setProjectToDelete(project)}><FaTrash /></button>
                        </div>
                      )}
                    </div>

                    <div onClick={() => navigate(`/dashboard/projects/${project._id}`)} className="cursor-pointer">
                      <h3 className="text-2xl font-bold leading-tight group-hover:text-primary transition-colors mb-4">{project.title}</h3>
                      <p className="text-foreground-muted text-sm line-clamp-2 leading-relaxed">{project.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                        <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest mb-1">Budget</p>
                        <p className="text-lg font-bold">NPR {project.budget?.toLocaleString()}</p>
                      </div>
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                        <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest mb-1">Timeline</p>
                        <p className="text-sm font-bold truncate">
                          {project.startDate ? new Date(project.startDate).toLocaleDateString() : "TBD"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => navigate(`/dashboard/projects/${project._id}`)}
                    className="px-8 py-4 bg-white/[0.02] border-t border-white/5 flex justify-between items-center group-hover:bg-primary/5 transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-bold text-foreground-muted flex items-center gap-2">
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

        {/* Join Project Modal */}
        {showJoinModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-xl z-[4000] flex items-center justify-center p-4 animate-fade-in">
            <div className="card max-w-md w-full p-10 animate-scale-in border-primary/20 shadow-2xl bg-neutral-900">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                    <FaKey size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold uppercase tracking-tight">Join Project</h2>
                    <p className="text-foreground-muted text-xs">Enter your invitation code</p>
                  </div>
                </div>
                <button onClick={() => setShowJoinModal(false)} className="text-foreground-muted hover:text-white transition-colors">
                  <FaTimes />
                </button>
              </div>

              <form onSubmit={handleJoin} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-[0.2em] ml-1">Invitation Code</label>
                  <input
                    type="text"
                    placeholder="E.G. 123456"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    className="w-full px-8 py-5 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all text-center text-3xl font-black tracking-[0.5em] placeholder:text-gray-800 placeholder:tracking-normal"
                    required
                    maxLength={6}
                  />
                </div>
                <button type="submit" disabled={loading} className="btn btn-primary w-full py-5 font-bold shadow-xl shadow-primary/20 text-lg">
                  {loading ? "VERIFYING..." : "JOIN PROJECT"}
                </button>
                <p className="text-center text-[10px] text-foreground-muted uppercase tracking-widest leading-relaxed">
                  The 6-digit code sent to your email by the project owner
                </p>
              </form>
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
      <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest mb-1">{label}</p>
      <div className="text-base font-bold text-gray-200">{value}</div>
    </div>
  </div>
);

export default Projects;
