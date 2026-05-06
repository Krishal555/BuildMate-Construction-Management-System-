import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  FaTasks, FaCalendarPlus, FaClock, FaExclamationTriangle,
  FaDollarSign, FaHardHat, FaCheckCircle, FaProjectDiagram,
  FaDownload, FaSearch, FaFilter, FaChevronRight, FaTimes, FaLayerGroup,
  FaArrowsAltH, FaChartLine, FaInfoCircle, FaPrint, FaColumns, FaTable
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
  const [viewMode, setViewMode] = useState('Week');
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState('All');
  const [viewType, setViewType] = useState('Timeline'); // 'Timeline', 'Table'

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
    isCritical: false,
    status: 'Pending'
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
    const rippleTasks = adjustDependencies(updatedTask, tasks);
    setTasks(rippleTasks);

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
        setShowTaskForm(false);
      }
    } catch (err) { console.error(err); }
  };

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
    setTasks(prev => prev.map(t => (t.id || t._id) === taskId ? updatedTask : t));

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
    <div className="max-w-[1920px] mx-auto p-8 space-y-10 animate-fade-in">
       <Skeleton className="w-full h-20 rounded-2xl" />
       <div className="grid grid-cols-4 gap-6"><Skeleton className="h-32 rounded-3xl" /><Skeleton className="h-32 rounded-3xl" /><Skeleton className="h-32 rounded-3xl" /><Skeleton className="h-32 rounded-3xl" /></div>
       <Skeleton className="w-full h-[600px] rounded-2xl" />
    </div>
  );

  return (
    <div className="p-0 md:p-6 lg:p-8 max-w-[1920px] mx-auto w-full bg-background min-h-screen text-foreground transition-all duration-300">

      {/* ── HEADER ────────────────── */}
      <header className="mb-8 flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 pb-6 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2 text-primary font-black text-[10px] uppercase tracking-[0.2em] mb-2">
            <FaLayerGroup size={10}/> Project Governance
          </div>
          <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
            Gantt Timeline <span className="text-xs font-bold text-foreground-muted bg-foreground/5 px-2 py-0.5 rounded-lg border border-border">v2.4</span>
          </h1>
          <p className="text-sm text-foreground-muted font-medium mt-1">Master schedule for residential development projects.</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
          <div className="flex bg-card border border-border p-1 rounded-xl shadow-sm">
            <button onClick={() => setViewType('Timeline')} className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all ${viewType === 'Timeline' ? 'bg-primary text-white shadow-lg' : 'text-foreground-muted hover:bg-foreground/5'}`}><FaProjectDiagram size={12}/> Timeline</button>
            <button onClick={() => setViewType('Table')} className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all ${viewType === 'Table' ? 'bg-primary text-white shadow-lg' : 'text-foreground-muted hover:bg-foreground/5'}`}><FaTable size={12}/> List</button>
          </div>

          <div className="flex bg-card border border-border p-1 rounded-xl shadow-sm">
            {['Day', 'Week', 'Month'].map(m => (
              <button key={m} onClick={() => setViewMode(m)} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${viewMode === m ? 'bg-foreground/10 text-foreground' : 'text-foreground-muted hover:bg-foreground/5'}`}>{m}</button>
            ))}
          </div>

          <button onClick={() => setShowTaskForm(true)} className="btn btn-primary px-6 py-3 rounded-xl flex items-center justify-center gap-2 font-black text-[10px] uppercase tracking-widest shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all">
            <FaCalendarPlus size={14}/> Create Task
          </button>
        </div>
      </header>

      {/* ── HUD ─────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card p-6 border-l-4 border-l-primary flex flex-col justify-between h-32 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 text-primary/10"><FaCheckCircle size={48}/></div>
          <p className="text-[10px] font-black uppercase text-foreground-muted tracking-widest">Completion</p>
          <div>
            <h3 className="text-3xl font-black text-foreground">{stats.completion}%</h3>
            <div className="w-full h-1 bg-foreground/5 rounded-full mt-2 overflow-hidden"><div className="h-full bg-primary" style={{width: `${stats.completion}%`}}/></div>
          </div>
        </div>
        <div className="card p-6 border-l-4 border-l-blue-500 flex flex-col justify-between h-32 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 text-blue-500/10"><FaDollarSign size={48}/></div>
          <p className="text-[10px] font-black uppercase text-foreground-muted tracking-widest">Budget Utilization</p>
          <div>
            <h3 className="text-3xl font-black text-foreground">Rs. {(stats.actual / 100000).toFixed(1)}L</h3>
            <p className="text-[10px] font-bold text-foreground-muted mt-1 uppercase">Allocated: Rs. {(stats.budget / 100000).toFixed(1)}L</p>
          </div>
        </div>
        <div className="card p-6 border-l-4 border-l-rose-500 flex flex-col justify-between h-32 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 text-rose-500/10"><FaExclamationTriangle size={48}/></div>
          <p className="text-[10px] font-black uppercase text-foreground-muted tracking-widest">Schedule Variance</p>
          <div>
            <h3 className={`text-3xl font-black ${stats.delayed > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{stats.delayed} Delayed</h3>
            <p className="text-[10px] font-bold text-foreground-muted mt-1 uppercase">{stats.delayed > 0 ? 'Action Required' : 'On Track'}</p>
          </div>
        </div>
        <div className="card p-6 border-l-4 border-l-amber-500 flex flex-col justify-between h-32 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 text-amber-500/10"><FaHardHat size={48}/></div>
          <p className="text-[10px] font-black uppercase text-foreground-muted tracking-widest">Team Deployment</p>
          <div>
            <h3 className="text-3xl font-black text-foreground">{tasks.reduce((a,b)=>a+(b.laborUnits||0),0)} Units</h3>
            <p className="text-[10px] font-bold text-foreground-muted mt-1 uppercase">Daily Active Labour</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className={`${selectedTask ? 'xl:col-span-8' : 'xl:col-span-12'} transition-all duration-500 bg-card border border-border rounded-2xl overflow-hidden shadow-2xl`}>
          <div className="px-6 py-4 border-b border-border/60 bg-foreground/[0.01] flex justify-between items-center">
            <div className="flex gap-4 items-center">
               <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500"/><span className="text-[9px] font-black uppercase tracking-widest text-foreground-muted">Standard</span></div>
               <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-purple-500"/><span className="text-[9px] font-black uppercase tracking-widest text-foreground-muted">Critical Path</span></div>
               <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500"/><span className="text-[9px] font-black uppercase tracking-widest text-foreground-muted">Completed</span></div>
            </div>
            <div className="flex items-center gap-3">
              <FaSearch className="text-foreground-muted" size={12}/>
              <input value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="Filter tasks…" className="bg-transparent text-[10px] font-bold uppercase tracking-widest outline-none w-32 border-b border-transparent focus:border-primary transition-all"/>
            </div>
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
          <div className="xl:col-span-4 animate-in slide-in-from-right-10 duration-500">
            <div className="bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden border-t-8 border-t-primary h-full">
              <div className="p-6 border-b border-border/60 flex justify-between items-center bg-foreground/[0.01]">
                <span className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em]">Task Intelligence</span>
                <button onClick={() => setSelectedTask(null)} className="p-2 rounded-xl hover:bg-foreground/5 text-foreground-muted"><FaTimes size={14} /></button>
              </div>

              <div className="p-8 flex-1 overflow-y-auto space-y-8">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider border ${selectedTask.isCritical ? 'bg-purple-500/10 text-purple-600 border-purple-500/20' : 'bg-primary/10 text-primary border-primary/20'}`}>
                      {selectedTask.isCritical ? 'Critical Path' : 'Standard Priority'}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider bg-foreground/5 border border-border text-foreground-muted">{selectedTask.status || 'Pending'}</span>
                  </div>
                  <h2 className="text-2xl font-black text-foreground leading-tight">{selectedTask.name}</h2>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-foreground/[0.02] p-4 rounded-2xl border border-border/40">
                       <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest mb-1">Start Date</p>
                       <p className="text-sm font-black text-foreground">{new Date(selectedTask.startDate).toLocaleDateString()}</p>
                    </div>
                    <div className="bg-foreground/[0.02] p-4 rounded-2xl border border-border/40">
                       <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest mb-1">End Date</p>
                       <p className="text-sm font-black text-foreground">{new Date(selectedTask.endDate).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-end">
                      <p className="text-[10px] font-black uppercase text-foreground-muted tracking-widest">Real-time Progress</p>
                      <span className="text-sm font-black text-primary">{selectedTask.progress}%</span>
                    </div>
                    <div className="w-full h-3 bg-foreground/5 rounded-full overflow-hidden border border-border/40">
                      <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${selectedTask.progress}%` }}></div>
                    </div>
                  </div>

                  <div className="p-5 bg-blue-500/5 border border-blue-500/20 rounded-2xl">
                    <div className="flex items-center gap-2 mb-2 text-blue-600 font-black text-[10px] uppercase tracking-widest">
                      <FaDollarSign size={10}/> Financial Metrics
                    </div>
                    <div className="flex justify-between">
                       <div><p className="text-[9px] font-bold text-foreground-muted">Budget</p><p className="text-sm font-black">Rs. {(selectedTask.budgetCost || 0).toLocaleString()}</p></div>
                       <div className="text-right"><p className="text-[9px] font-bold text-foreground-muted">Actual</p><p className="text-sm font-black">Rs. {(selectedTask.actualCost || 0).toLocaleString()}</p></div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-border/60 bg-foreground/[0.01] flex gap-3">
                <button onClick={() => { setNewTask({ ...selectedTask }); setShowTaskForm(true); }} className="flex-1 py-4 rounded-xl bg-primary text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-primary/20 transition-all hover:scale-[1.02]">Modify Schedule</button>
                <button className="p-4 rounded-xl border border-border text-foreground-muted hover:bg-foreground/5 transition-all"><FaPrint size={14}/></button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Task Creation/Edit Modal */}
      {showTaskForm && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-background/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-2xl border border-border/60 shadow-xl rounded-2xl flex flex-col max-h-[90vh] overflow-hidden">
            <div className="p-6 md:p-8 border-b border-border/60 flex justify-between items-center bg-foreground/[0.02]">
              <div>
                <p className="text-primary text-[11px] font-semibold tracking-wider mb-1 uppercase">Work Configuration</p>
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">{newTask.id || newTask._id ? 'Edit Schedule Item' : 'New Task Entry'}</h2>
              </div>
              <button onClick={() => setShowTaskForm(false)} className="w-10 h-10 rounded-xl hover:bg-foreground/5 flex items-center justify-center text-foreground-muted transition-all"><FaTimes size={16} /></button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); handleTaskAction(newTask); }} className="p-6 md:p-8 space-y-6 overflow-y-auto custom-scrollbar">
              <div className="space-y-6">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-foreground-muted mb-1.5 tracking-wider">Task Specification</label>
                  <input type="text" placeholder="e.g. Ground Floor RCC Slab Casting…" className="w-full bg-card border border-border/60 rounded-xl p-3.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={newTask.name} onChange={e => setNewTask({ ...newTask, name: e.target.value })} required />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-foreground-muted mb-1.5 tracking-wider">Work Category</label>
                    <select className="w-full bg-card border border-border/60 rounded-xl p-3.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm appearance-auto" value={newTask.type} onChange={e => setNewTask({ ...newTask, type: e.target.value })}>
                      <option value="task">Standard Construction</option>
                      <option value="milestone">Critical Milestone</option>
                      <option value="project">Parent Phase</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-foreground-muted mb-1.5 tracking-wider">Risk Governance</label>
                    <select className="w-full bg-card border border-border/60 rounded-xl p-3.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm appearance-auto" value={newTask.riskLevel} onChange={e => setNewTask({ ...newTask, riskLevel: e.target.value })}>
                      <option value="Low">Low - Stable</option>
                      <option value="Medium">Medium - Monitored</option>
                      <option value="High">High - Critical Path</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-foreground-muted mb-1.5 tracking-wider">Commencement Date</label>
                    <input type="date" className="w-full bg-card border border-border/60 rounded-xl p-3.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={newTask.startDate ? format(new Date(newTask.startDate), 'yyyy-MM-dd') : ''} onChange={e => setNewTask({ ...newTask, startDate: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-foreground-muted mb-1.5 tracking-wider">Target Completion</label>
                    <input type="date" className="w-full bg-card border border-border/60 rounded-xl p-3.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={newTask.endDate ? format(new Date(newTask.endDate), 'yyyy-MM-dd') : ''} onChange={e => setNewTask({ ...newTask, endDate: e.target.value })} required />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-foreground-muted mb-1.5 tracking-wider">Budget Allocation (NPR)</label>
                    <input type="number" className="w-full bg-card border border-border/60 rounded-xl p-3.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={newTask.budgetCost} onChange={e => setNewTask({ ...newTask, budgetCost: parseInt(e.target.value) })} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-foreground-muted mb-1.5 tracking-wider">Labour Force Units</label>
                    <input type="number" className="w-full bg-card border border-border/60 rounded-xl p-3.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={newTask.laborUnits} onChange={e => setNewTask({ ...newTask, laborUnits: parseInt(e.target.value) })} />
                  </div>
                </div>

                <div className="flex items-center gap-4 bg-primary/5 p-4 rounded-xl border border-primary/20">
                  <input type="checkbox" id="is-critical" className="w-5 h-5 accent-primary cursor-pointer rounded" checked={newTask.isCritical} onChange={e => setNewTask({ ...newTask, isCritical: e.target.checked })} />
                  <label htmlFor="is-critical" className="text-xs font-semibold uppercase tracking-wider text-primary cursor-pointer">Mark as Critical Path Item</label>
                </div>
              </div>

              <div className="pt-6 flex gap-4">
                <button type="button" onClick={() => setShowTaskForm(false)} className="flex-1 py-3 rounded-xl border border-border text-xs font-bold uppercase tracking-wider hover:bg-foreground/5 transition-all text-foreground-muted">Dismiss</button>
                <button type="submit" className="flex-[1.5] py-3 rounded-xl bg-primary text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-primary/20 hover:scale-[1.01] active:scale-95 transition-all">Commit Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GanttDashboard;
