import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  FaTasks, FaCalendarPlus, FaClock, FaExclamationTriangle,
  FaDollarSign, FaHardHat, FaCheckCircle, FaProjectDiagram,
  FaDownload, FaSearch, FaFilter, FaChevronRight, FaTimes, FaLayerGroup,
  FaArrowsAltH, FaChartLine, FaInfoCircle, FaPrint
} from 'react-icons/fa';
import { differenceInDays, addDays, format } from 'date-fns';
import GanttChart from './components/GanttChart';
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useToast } from "../../context/ToastContext.jsx";

const GanttDashboard = () => {
  const { id: projectId } = useParams();
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [viewMode, setViewMode] = useState('Day');
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState('All');

  const [newTask, setNewTask] = useState({
    name: '',
    startDate: '',
    endDate: '',
    progress: 0,
    type: 'task',
    dependencies: [],
    budgetCost: 0,
    actualCost: 0,
    laborUnits: 1,
    riskLevel: 'Low',
    isCritical: false
  });

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (data.success && data.data) {
        setTasks(data.data.map(t => ({ ...t, id: t._id })));
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }, [projectId]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleTaskChange = async (updatedTask) => {
    // 1. Dependency Ripple Effect
    const rippleTasks = adjustDependencies(updatedTask, tasks);
    setTasks(rippleTasks);

    // 2. Persist changes
    try {
      const tasksToUpdate = rippleTasks.filter(t => {
        const original = tasks.find(ot => ot.id === t.id);
        return original.startDate !== t.startDate || original.endDate !== t.endDate;
      });

      for (const t of tasksToUpdate) {
        await fetch(`/api/projects/${projectId}/tasks/${t.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            startDate: t.startDate,
            endDate: t.endDate,
            progress: t.progress
          })
        });
      }
    } catch (err) { console.error(err); }
  };

  const adjustDependencies = (updatedTask, allTasks) => {
    let tasksCopy = [...allTasks];
    const index = tasksCopy.findIndex(t => t.id === updatedTask.id);
    if (index === -1) return allTasks;
    tasksCopy[index] = updatedTask;

    const queue = [updatedTask];
    const visited = new Set();

    while (queue.length > 0) {
      const current = queue.shift();
      if (visited.has(current.id)) continue;
      visited.add(current.id);

      const currentEnd = new Date(current.endDate);

      tasksCopy.forEach((task, i) => {
        if (task.dependencies?.includes(current.id)) {
          const taskStart = new Date(task.startDate);
          if (taskStart < currentEnd) {
            const duration = differenceInDays(new Date(task.endDate), taskStart);
            const newStart = currentEnd;
            const newEnd = addDays(newStart, duration);

            tasksCopy[i] = { ...task, startDate: newStart, endDate: newEnd };
            queue.push(tasksCopy[i]);
          }
        }
      });
    }
    return tasksCopy;
  };

  const handleTaskAction = async (taskData) => {
    const isEdit = !!(taskData.id || taskData._id);
    const url = isEdit
      ? `/api/projects/${projectId}/tasks/${taskData.id || taskData._id}`
      : `/api/projects/${projectId}/tasks`;

    try {
      const resp = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(taskData)
      });
      const data = await resp.json();
      if (resp.ok) {
        addToast(`Task ${isEdit ? 'updated' : 'created'} successfully`, "success");
        fetchTasks();
        setNewTask({
          name: '', startDate: '', endDate: '', progress: 0,
          type: 'task', dependencies: [], budgetCost: 0,
          actualCost: 0, laborUnits: 1, riskLevel: 'Low', isCritical: false
        });
        setShowTaskForm(false);
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (selectedTask) {
      window.dispatchEvent(new CustomEvent('gantt-scroll-task', { detail: { task: selectedTask } }));
    }
  }, [selectedTask]);

  const stats = useMemo(() => {
    if (tasks.length === 0) return { completion: 0, budget: 0, actual: 0, delayed: 0, risks: 0 };
    const budget = tasks.reduce((a, b) => a + (b.budgetCost || 0), 0);
    const actual = tasks.reduce((a, b) => a + (b.actualCost || 0), 0);
    const delayed = tasks.filter(t => new Date(t.endDate) < new Date() && t.progress < 100).length;
    const risks = tasks.filter(t => t.riskLevel === 'High').length;
    return {
      completion: Math.round(tasks.reduce((a, b) => a + (b.progress || 0), 0) / tasks.length),
      budget,
      actual,
      delayed,
      risks,
      total: tasks.length
    };
  }, [tasks]);

  const updateTaskDetails = async (updates) => {
    if (!selectedTask) return;
    const taskId = selectedTask.id || selectedTask._id;
    const updatedTask = { ...selectedTask, ...updates };
    setSelectedTask(updatedTask);

    // Update local state
    setTasks(prev => prev.map(t => (t.id || t._id) === taskId ? updatedTask : t));

    // Persist
    try {
      await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(updates)
      });
    } catch (err) { console.error(err); }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase());
      const isDelayed = new Date(t.endDate) < new Date() && t.progress < 100;
      const isOngoing = t.progress > 0 && t.progress < 100;

      if (filterStatus === 'Delayed') return matchesSearch && isDelayed;
      if (filterStatus === 'Ongoing') return matchesSearch && isOngoing;
      return matchesSearch;
    });
  }, [tasks, searchQuery, filterStatus]);

  if (loading && tasks.length === 0) return (
    <div className="max-w-[1920px] mx-auto p-8 space-y-10">
      <div className="flex justify-between items-end pb-8 border-b border-border">
        <div className="space-y-4">
          <Skeleton className="w-48 h-10 rounded-lg" />
          <Skeleton className="w-96 h-4 rounded-md" />
        </div>
        <div className="flex gap-4">
          <Skeleton className="w-32 h-12 rounded-xl" />
          <Skeleton className="w-32 h-12 rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-40 rounded-[2.5rem]" />)}
      </div>
      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12">
          <Skeleton className="w-full h-[600px] rounded-2xl" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-0 md:p-6 lg:p-8 max-w-[1920px] mx-auto w-full bg-background min-h-screen text-foreground selection:bg-primary/20 transition-colors duration-300 page-container">

      {/* ── HEADER ────────────────── */}
      <header className="mb-8 flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 pb-8 border-b border-border">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-white">
              <FaTasks size={16} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Project Timeline</h1>
          </div>
          <p className="text-xs text-foreground-muted font-medium">
            Manage construction schedules, dependencies, and task progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <div className="view-toggle border border-border bg-card">
            {['All', 'Ongoing', 'Delayed'].map(type => (
              <button
                key={type}
                onClick={() => setFilterStatus(type)}
                className={`view-toggle-btn ${filterStatus === type ? 'active' : ''}`}
              >
                {type}
              </button>
            ))}
          </div>
          <div className="relative group flex-1 md:flex-none">
            <input
              type="text"
              placeholder="Filter tasks..."
              className="bg-card border border-border rounded-lg pl-10 pr-4 py-2.5 text-xs font-semibold w-full md:w-64 focus:border-primary outline-none transition-all"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted" />
          </div>

          <div className="view-toggle bg-card/80 border border-border shadow-sm backdrop-blur-sm">
            <button
              onClick={() => {
                window.dispatchEvent(new CustomEvent('gantt-scroll-today'));
              }}
              className="px-4 py-2 text-[10px] font-black uppercase tracking-widest text-foreground-muted hover:text-primary transition-all flex items-center gap-2 border-r border-border"
            >
              <FaClock size={12} /> Today
            </button>
            {['Day', 'Week', 'Month'].map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`view-toggle-btn ${viewMode === mode ? 'active' : ''}`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-lg border border-border text-[10px] font-bold uppercase tracking-widest hover:bg-foreground/5 transition-all flex items-center gap-2"
          >
            <FaPrint /> Export
          </button>

          <button
            onClick={() => setShowTaskForm(true)}
            className="flex-1 md:flex-none btn btn-primary px-8 py-3 rounded-lg flex items-center justify-center gap-2 font-bold text-xs shadow-lg shadow-primary/20 active:scale-95 transition-all"
          >
            <FaCalendarPlus size={14} /> New Task
          </button>
        </div>
      </header>

      {/* ── HUD ─────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatTile label="Completion" value={`${stats.completion}%`} progress={stats.completion} color="text-primary" />
        <StatTile label="Budget" value={`Rs. ${(stats.budget / 1000).toFixed(1)}k`} subLabel={`Actual: Rs. ${(stats.actual / 1000).toFixed(1)}k`} color="text-foreground" />
        <StatTile label="Delays" value={stats.delayed} status={stats.delayed > 0 ? "Delayed" : "On Track"} color={stats.delayed > 0 ? "text-rose-500" : "text-emerald-500"} />
        <StatTile label="Risks" value={stats.risks} subLabel="High-priority alerts" color={stats.risks > 0 ? "text-amber-500" : "text-blue-500"} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className={`${selectedTask ? 'xl:col-span-8' : 'xl:col-span-12'} transition-all duration-500`}>
          <div className="px-6 py-4 border border-border bg-card rounded-t-lg flex justify-between items-center border-b-0">
            <div className="flex gap-6 items-center">
              <Legend color="bg-blue-500" label="Task" />
              <Legend color="bg-purple-600" label="Critical" />
              <Legend color="bg-amber-600" label="Milestone" />
              <Legend color="bg-emerald-500" label="Done" />
            </div>
            <p className="text-[9px] font-bold text-foreground-muted uppercase tracking-widest">Interactive Timeline</p>
          </div>

          <div className="h-[700px] relative">
            <GanttChart
              tasks={filteredTasks}
              viewMode={viewMode}
              onTaskChange={handleTaskChange}
              onSelectTask={setSelectedTask}
            />
          </div>
        </div>

        {/* ── SIDEBAR ────────────────────── */}
        {selectedTask && (
          <div className="xl:col-span-4 h-full animate-in slide-in-from-right-10 duration-500 flex flex-col">
            <div className="bg-card border border-border rounded-xl shadow-xl flex flex-col h-full overflow-hidden border-t-4 border-t-primary">
              <div className="p-6 border-b border-border flex justify-between items-center bg-foreground/[0.02]">
                <span className="text-xs font-bold text-foreground-muted uppercase tracking-widest">Task Details</span>
                <button onClick={() => setSelectedTask(null)} className="p-2 rounded-lg hover:bg-foreground/5 text-foreground-muted"><FaTimes size={14} /></button>
              </div>

              <div className="p-8 flex-1 overflow-y-auto space-y-8">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest border ${selectedTask.isCritical ? 'bg-purple-500/10 text-purple-600 border-purple-500/20' : 'bg-primary/10 text-primary border-primary/20'}`}>
                      {selectedTask.isCritical ? 'Critical' : 'Normal'}
                    </span>
                    <span className="text-[9px] font-bold text-foreground-muted uppercase">{selectedTask.type}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-foreground leading-tight mb-2">{selectedTask.name}</h2>
                </div>

                {/* Status & Label Management */}
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase text-foreground-muted tracking-widest">Status</label>
                    <select
                      className="w-full bg-foreground/5 border border-border rounded-lg p-3 text-sm font-semibold outline-none focus:border-primary"
                      value={selectedTask.status || 'Pending'}
                      onChange={(e) => updateTaskDetails({ status: e.target.value })}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Delayed">Delayed</option>
                      <option value="At Risk">At Risk</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase text-foreground-muted tracking-widest">Custom Label</label>
                    <input
                      type="text"
                      className="w-full bg-foreground/5 border border-border rounded-lg p-3 text-sm font-semibold outline-none focus:border-primary"
                      placeholder="e.g. Needs Approval"
                      value={selectedTask.customLabel || ""}
                      onChange={(e) => updateTaskDetails({ customLabel: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-6 border-t border-border">
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold uppercase text-foreground-muted">Period</p>
                    <p className="text-xs font-bold">{new Date(selectedTask.startDate).toLocaleDateString()} - {new Date(selectedTask.endDate).toLocaleDateString()}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold uppercase text-foreground-muted">Budget</p>
                    <p className="text-xs font-bold">Rs. {(selectedTask.budgetCost || 0).toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <p className="text-[10px] font-bold uppercase text-foreground-muted">Progress</p>
                    <span className="text-sm font-bold text-primary">{selectedTask.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-foreground/5 rounded-full overflow-hidden border border-border">
                    <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${selectedTask.progress}%` }}></div>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-border bg-foreground/[0.03] flex gap-3">
                <button
                  onClick={() => alert(`Audit Log for ${selectedTask.name}:\n- Task Created: ${new Date(selectedTask.createdAt || Date.now()).toLocaleDateString()}\n- Last Status Update: ${selectedTask.status}\n- Ripple Effect sequence: Nominal`)}
                  className="flex-1 btn btn-secondary py-3 text-xs font-bold"
                >
                  Audit
                </button>
                <button
                  onClick={() => {
                    setNewTask({ ...selectedTask });
                    setShowTaskForm(true);
                  }}
                  className="flex-1 btn btn-primary py-3 text-xs font-bold"
                >
                  Edit Task
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Task Creation/Edit Modal */}
      {showTaskForm && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-background/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-2xl border border-border shadow-2xl rounded-2xl flex flex-col max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-border flex justify-between items-center bg-foreground/[0.02]">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  {newTask.id || newTask._id ? 'Edit Task Details' : 'Add New Work Item'}
                </h2>
                <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest mt-1">Construction Management System</p>
              </div>
              <button
                onClick={() => setShowTaskForm(false)}
                className="w-10 h-10 rounded-lg hover:bg-foreground/5 flex items-center justify-center text-foreground-muted"
              >
                <FaTimes size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); handleTaskAction(newTask); }}
              className="p-8 space-y-8 overflow-y-auto"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-foreground-muted mb-2 ml-1 tracking-widest">Task Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Ground Floor Slab Casting (Birgunj Site)"
                    className="w-full bg-background border border-border rounded-xl p-4 text-sm font-semibold outline-none focus:border-primary focus:ring-4 ring-primary/5 transition-all shadow-sm"
                    value={newTask.name}
                    onChange={e => setNewTask({ ...newTask, name: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-muted mb-2 ml-1 tracking-widest">Work Type</label>
                  <select
                    className="w-full bg-background border border-border rounded-xl p-4 text-sm font-semibold outline-none focus:border-primary appearance-none cursor-pointer"
                    value={newTask.type}
                    onChange={e => setNewTask({ ...newTask, type: e.target.value })}
                  >
                    <option value="task">Standard Task</option>
                    <option value="milestone">Key Milestone</option>
                    <option value="project">Parent Phase</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-muted mb-2 ml-1 tracking-widest">Risk Level</label>
                  <select
                    className="w-full bg-background border border-border rounded-xl p-4 text-sm font-semibold outline-none focus:border-primary appearance-none cursor-pointer"
                    value={newTask.riskLevel}
                    onChange={e => setNewTask({ ...newTask, riskLevel: e.target.value })}
                  >
                    <option value="Low">Low - On Track</option>
                    <option value="Medium">Medium - At Risk</option>
                    <option value="High">High - Critical Path</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-muted mb-2 ml-1 tracking-widest">Start Date</label>
                  <input
                    type="date"
                    className="w-full bg-background border border-border rounded-xl p-4 text-sm font-semibold outline-none focus:border-primary"
                    value={newTask.startDate ? format(new Date(newTask.startDate), 'yyyy-MM-dd') : ''}
                    onChange={e => setNewTask({ ...newTask, startDate: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-muted mb-2 ml-1 tracking-widest">End Date</label>
                  <input
                    type="date"
                    className="w-full bg-background border border-border rounded-xl p-4 text-sm font-semibold outline-none focus:border-primary"
                    value={newTask.endDate ? format(new Date(newTask.endDate), 'yyyy-MM-dd') : ''}
                    onChange={e => setNewTask({ ...newTask, endDate: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-muted mb-2 ml-1 tracking-widest">Budget (NRs.)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-foreground-muted">Rs.</span>
                    <input
                      type="number"
                      className="w-full bg-background border border-border rounded-xl p-4 pl-12 text-sm font-bold outline-none focus:border-primary"
                      value={newTask.budgetCost}
                      onChange={e => setNewTask({ ...newTask, budgetCost: parseInt(e.target.value) })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-muted mb-2 ml-1 tracking-widest">Labor Allocation</label>
                  <div className="relative">
                    <FaHardHat className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/40" />
                    <input
                      type="number"
                      placeholder="Number of personnel"
                      className="w-full bg-background border border-border rounded-xl p-4 pl-12 text-sm font-bold outline-none focus:border-primary"
                      value={newTask.laborUnits}
                      onChange={e => setNewTask({ ...newTask, laborUnits: parseInt(e.target.value) ? parseInt(e.target.value) : 0 })}
                    />
                  </div>
                </div>

                <div className="md:col-span-2 flex items-center gap-4 bg-primary/5 p-4 rounded-xl border border-primary/10">
                  <input
                    type="checkbox"
                    id="is-critical"
                    className="w-5 h-5 accent-primary"
                    checked={newTask.isCritical}
                    onChange={e => setNewTask({ ...newTask, isCritical: e.target.checked })}
                  />
                  <label htmlFor="is-critical" className="text-xs font-bold text-foreground cursor-pointer">Mark as Critical Path Task</label>
                </div>
              </div>

              <div className="pt-8 border-t border-border flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowTaskForm(false)}
                  className="flex-1 py-4 rounded-xl border border-border text-xs font-bold hover:bg-foreground/5 transition-all outline-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-[1.5] py-4 rounded-xl bg-primary text-white text-xs font-bold shadow-lg shadow-primary/20 hover:scale-[1.01] active:scale-95 transition-all outline-none"
                >
                  {newTask.id || newTask._id ? 'Update Schedule Item' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )
      }
    </div >
  );
};

const StatTile = ({ label, value, subLabel, status, progress, color }) => (
  <div className="bg-card border border-border p-10 rounded-[2.5rem] shadow-xl hover:shadow-primary/5 transition-all group relative overflow-hidden flex flex-col justify-center">
    <div className="relative z-10">
      <p className="text-[10px] font-black uppercase text-foreground-muted tracking-[0.3em] mb-4">{label}</p>
      <div className="flex items-baseline gap-4 mb-4">
        <h3 className={`text-4xl font-bold tracking-tighter ${color}`}>{value}</h3>
        {status && <span className={`text-[9px] font-black px-2.5 py-1 rounded bg-current/10 border border-current/20 ${color} uppercase tracking-widest`}>{status}</span>}
      </div>
      {progress !== undefined ? (
        <div className="w-full h-1.5 bg-foreground/5 rounded-full overflow-hidden shadow-inner">
          <div className="h-full bg-primary transition-all duration-2000 ease-out" style={{ width: `${progress}%` }}></div>
        </div>
      ) : (
        <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-[0.1em]">{subLabel}</p>
      )}
    </div>
  </div>
);

const Metric = ({ icon, label, value }) => (
  <div className="flex items-start gap-5">
    <div className="w-14 h-14 rounded-2xl bg-foreground/5 flex items-center justify-center text-primary shrink-0 border border-border">
      {React.cloneElement(icon, { size: 20 })}
    </div>
    <div className="space-y-1">
      <p className="text-[9px] font-black uppercase tracking-widest text-foreground-muted">{label}</p>
      <p className="text-lg font-bold text-foreground">{value}</p>
    </div>
  </div>
);

const Field = ({ label, placeholder, type = "text", value, onChange, icon }) => (
  <div className="space-y-4">
    <label className="text-[11px] font-black uppercase tracking-widest text-foreground-muted ml-3">{label}</label>
    <div className="relative group">
      {icon && <div className="absolute left-6 top-1/2 -translate-y-1/2 text-primary/40 group-focus-within:text-primary transition-colors">{icon}</div>}
      <input
        required={type !== "number"}
        type={type}
        placeholder={placeholder}
        className="w-full bg-foreground/5 border-2 border-border focus:border-primary rounded-2xl p-6 text-sm font-black outline-none transition-all placeholder:text-foreground-muted/30 shadow-inner"
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  </div>
);

const Legend = ({ color, label }) => (
  <div className="flex items-center gap-3">
    <div className={`w-3.5 h-3.5 rounded-sm ${color} shadow-sm`}></div>
    <span className="text-[11px] font-black uppercase tracking-[0.15em] text-foreground-muted opacity-80">{label}</span>
  </div>
);

export default GanttDashboard;
