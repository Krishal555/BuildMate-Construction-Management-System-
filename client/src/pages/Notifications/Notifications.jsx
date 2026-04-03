import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getUserInvitations, getPurchaseRequests, respondToInvitation } from "../../services/dashboardService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { Bell, Check, X, Briefcase, ShoppingCart, Info, Clock, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Notifications = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [invitations, setInvitations] = useState([]);
  const [purchaseRequests, setPurchaseRequests] = useState([]);
  const [activeTab, setActiveTab] = useState("all");

  const fetchData = async () => {
    setLoading(true);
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
      setInvitations(invitesRes.invitations || []);

      // Fetch purchase requests if applicable for role
      let requestsRes = [];
      if (user?.role === "supplier" || user?.role === "admin" || user?.role === "engineer" || user?.role === "pm") {
        try {
          const reqs = await getPurchaseRequests(token);
          requestsRes = Array.isArray(reqs) ? reqs : (reqs.data || []);
        } catch (err) {
          console.error("Could not fetch purchase requests", err);
        }
      }
      setPurchaseRequests(requestsRes);

    } catch (err) {
      setError(err.message || "Failed to load notifications data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleInviteResponse = async (id, status) => {
    try {
      const token = localStorage.getItem("token");
      await respondToInvitation(token, id, status);
      fetchData(); // Refresh to update list
    } catch (err) {
      setError(err.message || "Failed to update invitation status.");
    }
  };

  // Abstract all items into a unified notification feed
  const feed = [];
  
  invitations.forEach(inv => {
    feed.push({
      id: `inv-${inv._id}`,
      type: "invitation",
      title: "Project Invitation",
      description: `You have been invited to join project by ${inv.projectId?.name || "Unknown"} as a ${inv.role}.`,
      date: inv.createdAt,
      status: inv.status,
      originalData: inv,
      icon: <Briefcase size={20} />,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10"
    });
  });

  purchaseRequests.forEach(req => {
    if (req.status === "Pending") {
      feed.push({
        id: `pr-${req._id}`,
        type: "request",
        title: "Purchase Request Pending",
        description: `Order PR-${req._id.substring(0,6).toUpperCase()} requires attention. Amount: NPR ${req.totalAmount || 0}`,
        date: req.createdAt,
        status: req.status,
        originalData: req,
        icon: <ShoppingCart size={20} />,
        color: "text-amber-500",
        bgColor: "bg-amber-500/10"
      });
    }
  });

  // Sort by date descending
  feed.sort((a, b) => new Date(b.date) - new Date(a.date));

  const filteredFeed = feed.filter(item => {
    if (activeTab === "all") return true;
    if (activeTab === "invites" && item.type === "invitation") return true;
    if (activeTab === "requests" && item.type === "request") return true;
    return false;
  });

  if (loading) return <Loading message="Syncing notifications..." />;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 card p-6 bg-gradient-to-r from-primary/10 to-transparent border-border">
        <div>
          <h1 className="text-3xl font-black text-foreground flex items-center gap-3">
            <div className="w-12 h-12 bg-primary/20 text-primary rounded-2xl flex items-center justify-center">
              <Bell size={24} />
            </div>
            Notification Center
          </h1>
          <p className="text-foreground-muted mt-2 font-medium">
            Stay updated with your latest alerts, invites, and required actions.
          </p>
        </div>
        
        {/* Tabs */}
        <div className="flex p-1 bg-white/5 border border-white/10 rounded-xl w-max">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'all' ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'text-foreground-muted hover:text-white hover:bg-white/5'}`}
          >
            All Updates
          </button>
          <button
            onClick={() => setActiveTab("invites")}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'invites' ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'text-foreground-muted hover:text-white hover:bg-white/5'}`}
          >
            Invites
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'requests' ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'text-foreground-muted hover:text-white hover:bg-white/5'}`}
          >
            Requests
          </button>
        </div>
      </div>

      {/* Feed List */}
      <div className="space-y-4">
        {filteredFeed.length === 0 ? (
          <div className="card p-12 flex flex-col items-center justify-center text-center border-dashed border-white/10">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 text-foreground-muted">
              <Bell size={32} />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">No up-to-date notifications</h3>
            <p className="text-foreground-muted max-w-md">You're all caught up! When there are new invites, requests, or updates, they will appear here.</p>
          </div>
        ) : (
          filteredFeed.map((item) => (
            <div key={item.id} className="card p-5 border-border hover:border-primary/30 transition-all flex flex-col sm:flex-row gap-5 group items-start sm:items-center">
              
              {/* Icon */}
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${item.bgColor} ${item.color}`}>
                {item.icon}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base font-bold text-foreground truncate">{item.title}</h3>
                  {item.status === "Pending" && (
                     <span className="text-[10px] uppercase tracking-widest font-black px-2 py-0.5 rounded bg-primary/20 text-primary">Action Required</span>
                  )}
                </div>
                <p className="text-sm text-foreground-muted mb-2 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
                <div className="flex items-center gap-4 text-xs font-semibold text-foreground-muted">
                  <span className="flex items-center gap-1.5"><Clock size={14} /> {new Date(item.date).toLocaleDateString()} at {new Date(item.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 shrink-0 sm:ml-4 w-full sm:w-auto mt-4 sm:mt-0 pt-4 sm:pt-0 border-t border-white/5 sm:border-0">
                {item.type === "invitation" && item.status === "Pending" ? (
                  <>
                    <button
                      onClick={() => handleInviteResponse(item.originalData._id, 'Accepted')}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 font-bold text-sm rounded-lg transition-colors border border-emerald-500/20"
                    >
                      <Check size={16} /> Accept
                    </button>
                    <button
                      onClick={() => handleInviteResponse(item.originalData._id, 'Rejected')}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 font-bold text-sm rounded-lg transition-colors border border-rose-500/20"
                    >
                      <X size={16} /> Reject
                    </button>
                  </>
                ) : item.type === "request" && item.status === "Pending" ? (
                  <button
                    onClick={() => navigate(`/dashboard/requests`)}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 font-bold text-sm rounded-lg transition-colors border border-primary/20"
                  >
                    View Request <ExternalLink size={16} />
                  </button>
                ) : (
                  <span className="px-3 py-1 bg-white/5 text-foreground-muted rounded-lg text-xs font-bold uppercase tracking-widest border border-white/10">
                    {item.status}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
