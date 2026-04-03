import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getUserInvitations, getPurchaseRequests, respondToInvitation, getNotifications, markNotificationsRead } from "../../services/dashboardService";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import { Bell, Check, X, Briefcase, ShoppingCart, Info, Clock, ExternalLink, Eye, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Notifications = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [invitations, setInvitations] = useState([]);
  const [purchaseRequests, setPurchaseRequests] = useState([]);
  const [generalNotifications, setGeneralNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchData = async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Authentication token missing.");

      // Fetch invitations (always safe)
      let invitesRes = { invitations: [] };
      try {
        invitesRes = await getUserInvitations(token);
      } catch (err) {
        console.error("Could not fetch invitations", err);
      }
      const sortedInvites = (invitesRes.invitations || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setInvitations(sortedInvites);

      // Fetch purchase requests if applicable for role
      let requestsRes = [];
      if (user?.role === "supplier" || user?.role === "admin" || user?.role === "engineer" || user?.role === "pm" || user?.role === "client") {
        try {
          const reqs = await getPurchaseRequests(token);
          requestsRes = Array.isArray(reqs) ? reqs : (reqs.data || []);
        } catch (err) {
          console.error("Could not fetch purchase requests", err);
        }
      }
      setPurchaseRequests(requestsRes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));

      // Fetch General Notifications
      try {
        const genRes = await getNotifications(token);
        const sortedGen = (Array.isArray(genRes) ? genRes : []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setGeneralNotifications(sortedGen);
      } catch (err) {
        console.error("Could not fetch general notifications", err);
      }

    } catch (err) {
      setError(err.message || "Failed to load notifications data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Handle automatic mark-as-read after viewing for 2 seconds
  useEffect(() => {
    if (generalNotifications.some(n => !n.read)) {
      const timer = setTimeout(async () => {
        try {
          const token = localStorage.getItem("token");
          await markNotificationsRead(token);
          setGeneralNotifications(prev => prev.map(n => ({ ...n, read: true })));
          window.dispatchEvent(new Event('notificationUpdated'));
        } catch (err) {
          console.error("Auto mark-read failed", err);
        }
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [generalNotifications]);

  const handleMarkRead = async () => {
    try {
      const token = localStorage.getItem("token");
      await markNotificationsRead(token);
      setGeneralNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setInvitations(prev => prev.map(i => ({ ...i, isRead: true })));
      setPurchaseRequests(prev => prev.map(r => ({ ...r, isRead: true })));
      window.dispatchEvent(new Event('notificationUpdated'));
      setSuccessMsg("All activities marked as read.");
    } catch (err) {
      console.error("Failed to mark notifications read", err);
    }
  };

  const handleInviteResponse = async (id, status) => {
    try {
      const token = localStorage.getItem("token");
      await respondToInvitation(token, id, status);

      // Update local state immediately
      setInvitations(prev => prev.map(inv =>
        inv._id === id ? { ...inv, status } : inv
      ));

      // Quietly refresh to ensure sync
      fetchData(true);

      setSuccessMsg(`Invitation ${status} successfully!`);

      // Dispatch a custom event so the sidebar can update immediately
      window.dispatchEvent(new Event('invitationStatusChanged'));
      window.dispatchEvent(new Event('notificationUpdated'));
    } catch (err) {
      setError(err.message || "Failed to update invitation status.");
    }
  };

  const hasNotifications = invitations.length > 0 || purchaseRequests.length > 0 || generalNotifications.length > 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {successMsg && <SuccessNotification message={successMsg} onClose={() => setSuccessMsg("")} />}

      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 card p-6 bg-gradient-to-br from-primary/10 via-transparent to-transparent border-border relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-primary/10 transition-all duration-700"></div>
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-foreground flex items-center gap-3">
            <div className="w-12 h-12 bg-primary text-foreground rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20">
              <Bell size={24} />
            </div>
            Notification <span className="text-primary italic">Center</span>
          </h1>
          <p className="text-foreground-muted mt-2 font-medium max-w-lg">
            Stay updated with your latest alerts, invites, and required actions across all project activities.
          </p>
        </div>

        {/* Tabs & Mark All - Redesigned to fit without scroll */}
        <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
          <nav className="flex items-center bg-foreground/5 border border-border p-1 rounded-2xl">
            <button
              onClick={() => setActiveTab("all")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'all' ? 'bg-primary text-foreground shadow-lg' : 'text-foreground-muted hover:text-foreground'}`}
            >
              <Bell size={14} /> Activities
            </button>
            <button
              onClick={() => setActiveTab("invites")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'invites' ? 'bg-primary text-foreground shadow-lg' : 'text-foreground-muted hover:text-foreground'}`}
            >
              <Briefcase size={14} /> Invites
              {invitations.filter(i => !i.isRead).length > 0 && (
                <span className="bg-foreground text-primary rounded-full px-1.5 py-0.5 text-[9px] font-black">{invitations.filter(i => !i.isRead).length}</span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("purchases")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'purchases' ? 'bg-primary text-foreground shadow-lg' : 'text-foreground-muted hover:text-foreground'}`}
            >
              <ShoppingCart size={14} /> Orders
              {purchaseRequests.filter(r => !r.isRead).length > 0 && (
                <span className="bg-foreground text-primary rounded-full px-1.5 py-0.5 text-[9px] font-black">{purchaseRequests.filter(r => !r.isRead).length}</span>
              )}
            </button>
          </nav>

          {(generalNotifications.some(n => !n.read) || invitations.some(i => !i.isRead) || purchaseRequests.some(r => !r.isRead)) && (
            <button
              onClick={() => handleMarkRead()}
              className="px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-primary hover:text-foreground underline underline-offset-8 decoration-primary/30 hover:decoration-primary transition-all duration-300 flex items-center gap-2 hover:bg-primary/5 rounded-lg"
            >
              <Check size={14} className="opacity-70" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <Loading message="Syncing notifications..." />
      ) : (
        <div className="space-y-4">
          {!hasNotifications && (
            <div className="card p-24 flex flex-col items-center justify-center bg-card border-dashed border-border rounded-[48px] relative overflow-hidden group transition-all hover:border-primary/40 min-h-[400px]">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
              <div className="w-24 h-24 bg-foreground/5 rounded-full flex items-center justify-center mb-8 relative group-hover:scale-110 transition-transform duration-500">
                <Bell size={48} className="text-foreground-muted group-hover:text-primary transition-colors" />
                <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              </div>
              <h2 className="text-2xl font-black uppercase tracking-tighter text-foreground mb-3 italic">
                The <span className="text-primary italic">Silence</span> is Golden!
              </h2>
              <p className="text-foreground-muted font-medium text-center max-w-sm mb-8">
                Your console is currently clear. Higher-level activities, invitations, and procurement alerts will surface here the moment they require your authority.
              </p>
              <div className="flex gap-4">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/30"></div>
                <div className="w-1.5 h-1.5 rounded-full bg-primary/30 animate-pulse"></div>
                <div className="w-1.5 h-1.5 rounded-full bg-primary/30"></div>
              </div>
            </div>
          )}

          {/* General Notifications Feed */}
          {activeTab === "all" && generalNotifications.map((notif) => (
            <div key={notif._id} className="card p-6 border-border hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/5 transition-all bg-card group relative animate-in slide-in-from-left-4 duration-500 flex gap-6 items-start">
              {!notif.read && <div className="absolute top-0 bottom-0 left-0 w-1 bg-primary rounded-l-full" />}
              <div className={`p-4 rounded-2xl shrink-0 transition-all duration-300 group-hover:rotate-6 bg-foreground/5 
                ${notif.type === 'error' ? 'text-rose-500 bg-rose-500/5' :
                  notif.type === 'success' ? 'text-emerald-500 bg-emerald-500/5' :
                    'text-primary bg-primary/5'}`}>
                {notif.type === 'error' ? <X size={24} /> : <Info size={24} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors truncate">{notif.title}</h3>
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-foreground-muted bg-foreground/5 px-2.5 py-1 rounded-full whitespace-nowrap self-start">
                    <Clock size={10} className="text-primary" /> {new Date(notif.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <p className="text-sm text-foreground-muted leading-relaxed max-w-3xl">{notif.body}</p>
              </div>
              {!notif.read && (
                <div className="absolute top-6 right-6">
                  <div className="w-2 h-2 bg-primary rounded-full animate-ping opacity-75"></div>
                </div>
              )}
            </div>
          ))}

          {/* Invitations Feed */}
          {(activeTab === "all" || activeTab === "invites") && invitations.map((inv) => {
            const inviterName = inv.projectId?.user?.name || "A team member";
            const projectTitle = inv.projectId?.title || "New Project";

            return (
              <div key={inv._id} className="card p-6 border-border hover:border-primary/30 hover:shadow-2xl hover:shadow-primary/5 transition-all bg-card flex flex-col lg:flex-row gap-6 group animate-in slide-in-from-left-4 duration-700">
                {!inv.isRead && <div className="absolute top-0 bottom-0 left-0 w-1 bg-blue-500 rounded-l-full" />}
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg bg-blue-500/10 text-blue-500 group-hover:scale-110 transition-transform">
                  <Briefcase size={28} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
                    <h3 className="text-xl font-black uppercase tracking-tight text-foreground">Project Collaboration</h3>
                    {inv.status === "Pending" && (
                      <span className="text-[9px] uppercase tracking-[0.2em] font-black px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 animate-pulse self-start sm:self-center">Authorization Needed</span>
                    )}
                  </div>
                  <div className="text-sm text-foreground-muted mb-4 leading-relaxed bg-foreground/3 md:p-3 md:rounded-xl md:border md:border-border/50">
                    <span className="font-bold text-foreground">{inviterName}</span> is requesting your expertise for <span className="font-bold text-primary italic underline decoration-primary/20 underline-offset-4">{projectTitle}</span>.
                    Assignment Role: <span className="px-3 py-0.5 rounded-full bg-foreground/10 text-foreground font-black uppercase text-[10px] tracking-widest ml-1">{inv.role.replace('_', ' ')}</span>
                  </div>
                  <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted/60">
                    <span className="flex items-center gap-1.5"><Clock size={12} className="text-blue-400" /> Received: {new Date(inv.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex flex-row items-center gap-3 shrink-0 lg:ml-4 w-full lg:w-auto mt-4 lg:mt-0 pt-4 lg:pt-0 border-t border-border lg:border-0 justify-end">
                  {inv.status === "Pending" ? (
                    <>
                      <button onClick={() => handleInviteResponse(inv._id, 'Accepted')} className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500 text-foreground font-black hover:bg-emerald-400 text-[10px] uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-emerald-500/20 active:scale-95"><Check size={14} /> Accept</button>
                      <button onClick={() => handleInviteResponse(inv._id, 'Rejected')} className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all border border-rose-500/20 active:scale-95"><X size={14} /> Decline</button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 px-4 py-2 bg-foreground/5 text-foreground-muted rounded-xl text-[10px] font-black uppercase tracking-[0.2em] border border-border">
                      <Eye size={12} /> {inv.status}
                    </div>
                  )}
                </div>
              </div>
            )
          })}

          {/* Purchase Requests Feed */}
          {(activeTab === "all" || activeTab === "purchases") && purchaseRequests.filter(r => r.status === 'Pending').map((req) => (
            <div key={req._id} className="card p-6 border-border hover:border-amber-500/30 hover:shadow-2xl hover:shadow-amber-500/5 transition-all bg-card flex flex-col lg:flex-row gap-6 group items-start lg:items-center relative animate-in slide-in-from-left-4 duration-1000">
              {!req.isRead && <div className="absolute top-0 bottom-0 left-0 w-1 bg-amber-500 rounded-l-full" />}
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg bg-amber-500/10 text-amber-500 group-hover:scale-110 transition-transform">
                <ShoppingCart size={28} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-black uppercase tracking-tight text-foreground">Procurement Alert</h3>
                  <span className="text-[9px] uppercase tracking-[0.2em] font-black px-2.5 py-1 rounded bg-amber-500/20 text-amber-500 border border-amber-500/10">Pending Approval</span>
                </div>
                <p className="text-sm text-foreground-muted mb-3 leading-relaxed">
                  Incoming requisition for <span className="font-bold text-foreground">{req.material}</span> on account <span className="font-black text-amber-500">BM-{req._id.substring(req._id.length - 6).toUpperCase()}</span>.
                  Market Value: <span className="text-emerald-500 font-black">NPR {req.totalAmount?.toLocaleString() || 0}</span>
                </p>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted/60">
                  <span className="flex items-center gap-1.5"><Clock size={12} className="text-amber-500" /> Logged: {new Date(req.createdAt).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 lg:ml-4 w-full lg:w-auto mt-4 lg:mt-0 pt-4 lg:pt-0 border-t border-border lg:border-0 justify-end">
                <button
                  onClick={() => navigate(`/dashboard/requests`)}
                  className="w-full lg:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-amber-500 text-foreground hover:bg-amber-400 font-black text-[10px] uppercase tracking-widest rounded-2xl transition-all shadow-xl shadow-amber-500/20 active:scale-95 group/btn"
                >
                  Authorize Pipeline <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
