import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { FaTasks, FaCalendarPlus, FaClock } from 'react-icons/fa';
import { Gantt, ViewMode } from 'gantt-task-react';
import "gantt-task-react/dist/index.css";

const GanttDashboard = () => {
  const { id: projectId } = useParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [newTask, setNewTask] = useState({ name: '', startDate: '', endDate: '', progress: 0 });
  const [viewMode, setViewMode] = useState(ViewMode.Day);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/projects/${projectId}/tasks`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if(data.success && data.data) {
        // Map backend mongo schema to gantt-task-react schema
        const mappedTasks = data.data.map(task => ({
           id: task._id,
           name: task.name,
           start: new Date(task.startDate),
           end: new Date(task.endDate),
           progress: task.progress || 0,
           type: 'task',
           isDisabled: false,
           project: projectId,
           styles: {
             progressColor: '#3b82f6',
             progressSelectedColor: '#2563eb'
           }
        }));
        setTasks(mappedTasks);
      }
    } catch(err) { console.error(err); }
    setLoading(false);
  }, [projectId]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const addTask = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:5000/api/projects/${projectId}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
           name: newTask.name,
           startDate: new Date(newTask.startDate),
           endDate: new Date(newTask.endDate),
           progress: Number(newTask.progress)
        })
      });
      if(res.ok) {
        setShowTaskForm(false);
        setNewTask({ name: '', startDate: '', endDate: '', progress: 0 });
        fetchTasks();
      }
    } catch(err) { console.error(err); }
  };

  const handleTaskChange = async (task) => {
    try {
      await fetch(`http://localhost:5000/api/projects/${projectId}/tasks/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
           startDate: task.start,
           endDate: task.end,
           progress: task.progress
        })
      });
      console.log("Task timeline updated successfully.");
      // Just visually updating is enough usually, but fetch ensures sync
      fetchTasks();
    } catch(err) { console.error(err); }
  };

  const handleTaskProgressChange = async (task) => {
      handleTaskChange(task);
  };

  const handleTaskDateChange = async (task) => {
      handleTaskChange(task);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto w-full animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 border-b border-border pb-4 gap-4">
        <div>
           <p className="text-primary font-bold tracking-widest text-xs uppercase mb-1 flex items-center gap-2"><FaClock/> Time Management</p>
           <h1 className="text-3xl font-black text-foreground">Interactive Gantt Timeline</h1>
        </div>
        <div className="flex gap-4 items-center">
           <select className="border border-border p-2 bg-background rounded-lg font-bold" value={viewMode} onChange={e => setViewMode(e.target.value)}>
               <option value={ViewMode.QuarterDay}>Quarter Day</option>
               <option value={ViewMode.HalfDay}>Half Day</option>
               <option value={ViewMode.Day}>Day Filter</option>
               <option value={ViewMode.Week}>Week Filter</option>
               <option value={ViewMode.Month}>Month Filter</option>
           </select>
           <button onClick={() => setShowTaskForm(!showTaskForm)} className="bg-primary hover:bg-primary/90 text-white font-bold py-2 px-4 rounded-xl flex items-center gap-2 shadow transition-transform active:scale-95">
              <FaCalendarPlus/> Add Segment
           </button>
        </div>
      </div>

      {showTaskForm && (
         <div className="bg-card border border-border p-6 rounded-2xl shadow-sm mb-6 animate-in slide-in-from-top-4 duration-300">
             <h2 className="font-bold mb-4 border-b border-border pb-2 text-foreground">Schedule New Project Component</h2>
             <form onSubmit={addTask} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                 <div className="md:col-span-2">
                     <label className="text-xs uppercase text-foreground-muted font-bold block mb-1">Segment Name</label>
                     <input required type="text" className="w-full border border-border bg-background p-2 rounded-xl text-foreground" value={newTask.name} onChange={e => setNewTask({...newTask, name: e.target.value})} />
                 </div>
                 <div>
                     <label className="text-xs uppercase text-foreground-muted font-bold block mb-1">Start Timeline</label>
                     <input required type="date" className="w-full border border-border bg-background p-2 rounded-xl text-foreground" value={newTask.startDate} onChange={e => setNewTask({...newTask, startDate: e.target.value})} />
                 </div>
                 <div>
                     <label className="text-xs uppercase text-foreground-muted font-bold block mb-1">End Timeline</label>
                     <input required type="date" className="w-full border border-border bg-background p-2 rounded-xl text-foreground" value={newTask.endDate} onChange={e => setNewTask({...newTask, endDate: e.target.value})} />
                 </div>
                 <button type="submit" className="bg-primary text-white p-2 rounded-xl font-bold transition-colors">Confirm Segment</button>
             </form>
         </div>
      )}

      <div className="bg-card p-4 rounded-2xl shadow-xl overflow-x-auto border border-border text-foreground">
          {tasks.length > 0 ? (
              <Gantt
                 tasks={tasks}
                 viewMode={viewMode}
                 onDateChange={handleTaskDateChange}
                 onProgressChange={handleTaskProgressChange}
                 listCellWidth={155}
                 columnWidth={60}
                 barCornerRadius={4}
                 rowHeight={40}
              />
          ) : (
              <div className="text-center py-20 bg-foreground/5 rounded-xl flex flex-col items-center">
                  <FaTasks className="text-4xl text-foreground-muted mb-4 opacity-40" />
                  <p className="text-foreground-muted font-bold">No timeline segments injected.</p>
                  <p className="text-foreground-muted text-sm mt-1 opacity-70">Add a segment to generate the Gantt rendering tree.</p>
              </div>
          )}
      </div>
    </div>
  );
};

export default GanttDashboard;
