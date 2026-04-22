import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useUserProfile } from "../../context/UserProfileContext.jsx";
import { useSocket } from "../../context/SocketContext";
import {
  getUserInvitations,
  getPurchaseRequests,
  respondToInvitation,
  getNotifications,
  markNotificationsRead,
} from "../../services/dashboardService";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import {
  Bell,
  Check,
  X,
  Briefcase,
  ShoppingCart,
  Info,
  Clock,
  Eye,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Inbox,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

/* ─── tiny helper ─── */
const Badge = ({ count }) =>
  count > 0 ? (
    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-black rounded-full bg-primary text-foreground leading-none">
      {count}
    </span>
  ) : null;

const Dot = ({ color = "bg-primary" }) => (
  <span className={`inline-block w-2 h-2 rounded-full ${color} shrink-0`} />
);

const TimeStamp = ({ date }) => (
  <span className="flex items-center gap-1.5 text-[11px] font-medium text-foreground-muted tabular-nums">
    <Clock size={11} />
    {new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })}
  </span>
);

/* ─── main component ─── */
const Notifications = () => {
  const { user } = useContext(AuthContext);
  const { viewProfile } = useUserProfile();
  const navigate = useNavigate();
  const socket = useSocket();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [invitations, setInvitations] = useState([]);
  const [purchaseRequests, setPurchaseRequests] = useState([]);
  const [generalNotifications, setGeneralNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState("all");

  /* ─── fetch ─── */
  const fetchData = async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Authentication token missing.");

      let invitesRes = { success: false, data: [] };
      try { invitesRes = await getUserInvitations(token); } catch (e) { console.error(e); }
      const invitesList = invitesRes?.success ? invitesRes.data : (invitesRes?.invitations || []);
      setInvitations(
        (invitesList || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      );

      let requestsRes = [];
      if (["supplier", "admin", "engineer", "pm", "client"].includes(user?.role)) {
        try {
          const res = await getPurchaseRequests(token);
          requestsRes = res?.success ? res.data : (Array.isArray(res) ? res : []);
        } catch (e) { console.error(e); }
      }
      setPurchaseRequests(
        requestsRes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      );

      try {
        const genRes = await getNotifications(token);
        const genList = genRes?.success ? genRes.data : (Array.isArray(genRes) ? genRes : []);
        setGeneralNotifications(
          (genList || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        );
      } catch (e) { console.error(e); }
    } catch (err) {
      setError(err.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user]);

  useEffect(() => {
    if (socket) {
      socket.on("notification", () => {
        fetchData(true);
      });
    }
    return () => {
      if (socket) socket.off("notification");
    };
  }, [socket]);

  /* auto mark-read after 2s */
  useEffect(() => {
    if (!generalNotifications.some((n) => !n.read)) return;
    const t = setTimeout(async () => {
      try {
        const token = localStorage.getItem("token");
        await markNotificationsRead(token);
        setGeneralNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        window.dispatchEvent(new Event("notificationUpdated"));
      } catch (e) { console.error(e); }
    }, 2000);
    return () => clearTimeout(t);
  }, [generalNotifications]);

  const handleMarkRead = async () => {
    try {
      const token = localStorage.getItem("token");
      await markNotificationsRead(token);
      setGeneralNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setInvitations((prev) => prev.map((i) => ({ ...i, isRead: true })));
      setPurchaseRequests((prev) => prev.map((r) => ({ ...r, isRead: true })));
      window.dispatchEvent(new Event("notificationUpdated"));
      setSuccessMsg("All activities marked as read.");
    } catch (e) { console.error(e); }
  };

  const handleInviteResponse = async (id, status) => {
    try {
      const token = localStorage.getItem("token");
      await respondToInvitation(token, id, status);
      setInvitations((prev) => prev.map((inv) => inv._id === id ? { ...inv, status } : inv));
      fetchData(true);
      setSuccessMsg(`Invitation ${status.toLowerCase()} successfully.`);
      window.dispatchEvent(new Event("invitationStatusChanged"));
      window.dispatchEvent(new Event("notificationUpdated"));
    } catch (err) {
      setError(err.message || "Failed to update invitation.");
    }
  };

  /* ─── derived activity feed ─── */
  const allActivity = React.useMemo(() => {
    const combined = [
      ...invitations.map(i => ({ ...i, activityType: 'invitation' })),
      ...purchaseRequests.map(p => ({ ...p, activityType: 'purchase' })),
      ...generalNotifications.map(n => ({ ...n, activityType: 'general' }))
    ];
    return combined.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [invitations, purchaseRequests, generalNotifications]);

  const handleNotificationClick = (item) => {
    if (item.activityType === 'invitation') {
      if (item.status === 'Accepted' && item.projectId?._id) {
        navigate(`/dashboard/projects/${item.projectId._id}`);
      }
      return;
    }

    if (item.activityType === 'purchase') {
      navigate('/dashboard/global-resources?tab=requests');
      return;
    }

    if (item.activityType === 'general') {
      if (item.projectId) {
        // Handle specific events with tabs
        let tab = 'overview';
        if (item.event === 'MATERIAL_UPDATE') tab = 'materials';
        if (item.event === 'DAILY_LOG_CREATED') tab = 'tracking';
        if (item.event === 'SITE_LOG_CREATED') tab = 'tracking';
        if (item.event?.includes('SURVEY')) tab = 'survey';
        if (item.event?.includes('DESIGN')) tab = 'design';
        if (item.event?.includes('LEGAL')) tab = 'legal';
        if (item.event?.includes('INSPECTION')) tab = 'inspection';
        
        navigate(`/dashboard/projects/${item.projectId}?tab=${tab}`);
      } else if (item.event === 'VERIFICATION_SUCCESS' || item.event === 'VERIFICATION_REJECTED') {
        if (user?.role === 'supplier') navigate('/dashboard/global-resources');
        else if (user?.role === 'contractor') navigate('/dashboard/suppliers');
      }
    }
  };

  /* ─── derived counts ─── */
  const unreadInvites = invitations.filter((i) => !i.isRead).length;
  const unreadOrders = purchaseRequests.filter((r) => !r.isRead).length;
  const unreadGen = generalNotifications.filter((n) => !n.read).length;
  const totalUnread = unreadInvites + unreadOrders + unreadGen;
  const hasAny = allActivity.length > 0;

  const tabs = [
    { id: "all", label: "All Activity", icon: Bell, count: totalUnread },
    { id: "invites", label: "Invitations", icon: Briefcase, count: unreadInvites },
    { id: "purchases", label: "Procurement", icon: ShoppingCart, count: unreadOrders },
  ];

  /* ─── render ─── */
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both" style={{ fontFamily: "'DM Sans', sans-serif" }}>

      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {successMsg && <SuccessNotification message={successMsg} onClose={() => setSuccessMsg("")} />}

      {/* ── PAGE HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border animate-in fade-in duration-700 delay-100 fill-mode-both">
        <div className="space-y-1">
          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-primary">
            Command Center
          </p>
          <h1 className="text-3xl font-black tracking-tight text-foreground leading-none">
            Notifications
          </h1>
        </div>

        {totalUnread > 0 && (
          <button
            onClick={handleMarkRead}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-foreground-muted hover:text-primary transition-colors duration-200 pb-0.5 border-b border-transparent hover:border-primary"
          >
            <Check size={13} />
            Mark all read
          </button>
        )}
      </div>

      {/* ── TABS ── */}
      <div className="tab-bar mb-6 animate-in zoom-in-95 duration-500 delay-300 fill-mode-both">
        {tabs.map(({ id, label, icon: Icon, count }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`tab-item ${active ? 'active' : ''}`}
            >
              <Icon size={14} className="shrink-0" />
              {label}
              {count > 0 && <Badge count={count} />}
            </button>
          );
        })}
      </div>

      {/* ── BODY ── */}
      {loading ? (
        <Loading message="Fetching notifications…" />
      ) : !hasAny ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          {activeTab === "all" ? (
            allActivity.map((item, idx) => (
              <div 
                key={item._id} 
                className="animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both cursor-pointer" 
                style={{ animationDelay: `${idx * 30 + 100}ms` }}
                onClick={() => handleNotificationClick(item)}
              >
                {item.activityType === 'general' ? (
                  <GeneralCard notif={item} onRespond={handleInviteResponse} navigate={navigate} />
                ) : item.activityType === 'invitation' ? (
                  <InvitationCard
                    inv={item}
                    onRespond={handleInviteResponse}
                    onViewProfile={viewProfile}
                  />
                ) : (
                  <PurchaseCard
                    req={item}
                    onNavigate={() => navigate('/dashboard/global-resources?tab=requests')}
                    onViewProfile={viewProfile}
                  />
                )}
              </div>
            ))
          ) : activeTab === "invites" ? (
            invitations.map((inv, idx) => (
              <div key={inv._id} className="animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both" style={{ animationDelay: `${idx * 40}ms` }}>
                <InvitationCard
                  inv={inv}
                  onRespond={handleInviteResponse}
                  onViewProfile={viewProfile}
                />
              </div>
            ))
          ) : (
            purchaseRequests.map((req, idx) => (
              <div key={req._id} className="animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both" style={{ animationDelay: `${idx * 40}ms` }}>
                <PurchaseCard
                  req={req}
                  onNavigate={() => navigate('/dashboard/global-resources?tab=requests')}
                  onViewProfile={viewProfile}
                />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════
   SUB-COMPONENTS
═══════════════════════════════════════════ */

/* Empty state */
const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-24 gap-4 rounded-2xl border border-dashed border-border bg-foreground/[0.02]">
    <div className="w-16 h-16 rounded-full bg-foreground/5 flex items-center justify-center">
      <Inbox size={28} className="text-foreground-muted" />
    </div>
    <div className="text-center space-y-1">
      <p className="font-bold text-foreground">You're all caught up</p>
      <p className="text-sm text-foreground-muted max-w-xs">
        Invitations, procurement alerts, and project updates will appear here.
      </p>
    </div>
  </div>
);

/* General notification card */
const GeneralCard = ({ notif, onRespond, navigate }) => {
  // Route verification notifications to a dedicated card
  if (notif.type === "verification_success" || notif.type === "verification_failure") {
    return <VerificationCard notif={notif} />;
  }

  const isError = notif.type === "error";
  const isSuccess = notif.type === "success";
  const isFinancial = notif.type === "financial";
  const isTask = notif.type === "task";

  const invitationId = notif.metadata?.invitationId;

  const handleNavigate = (e) => {
    if (invitationId) return; // Let buttons handle it
    if (notif.projectId) {
      const pid = notif.projectId._id || notif.projectId;
      let target = `/dashboard/projects/${pid}`;
      
      // Intelligent routing based on notif type
      if (notif.type === "financial") {
        target += "?tab=receipts";
      } else if (notif.type === "task") {
        target += "?tab=overview";
      } else if (notif.title?.toLowerCase().includes("material")) {
        target += "?tab=materials";
      }

      if (notif.metadata?.id) {
        target += `${target.includes("?") ? "&" : "?"}highlight=${notif.metadata.id}`;
      }

      navigate(target);
    }
  };

  return (
    <div
      onClick={handleNavigate}
      className={`relative flex flex-col md:flex-row gap-4 items-start md:items-center p-6 rounded-3xl border transition-all duration-500 hover:shadow-[0_12px_40px_rgba(0,0,0,0.12)] bg-card group transform translate-z-0 ${!notif.read ? "border-primary/30" : "border-border"} ${(notif.projectId && !invitationId) ? "cursor-pointer hover:border-primary/40 hover:-translate-y-1" : ""}`}
    >
      {/* unread bar */}
      {!notif.read && (
        <div className="absolute left-0 top-4 bottom-4 w-[3px] bg-primary rounded-r-full" />
      )}

      {/* icon */}
      <div
        className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
          notif.senderId?.profilePicture ? "bg-transparent" :
          isError ? "bg-rose-500/10 text-rose-500" :
          isSuccess ? "bg-emerald-500/10 text-emerald-500" :
            isFinancial ? "bg-emerald-500/10 text-emerald-500" :
              isTask ? "bg-indigo-500/10 text-indigo-500" :
                "bg-primary/10 text-primary"
          }`}
      >
        {notif.senderId?.profilePicture ? (
          <img src={notif.senderId.profilePicture} alt={notif.senderId.name} className="w-full h-full rounded-xl object-cover border border-border" />
        ) : isError ? <AlertCircle size={16} /> :
          isSuccess ? <CheckCircle2 size={16} /> :
            isFinancial ? <ShoppingCart size={16} /> :
              isTask ? <CheckCircle2 size={16} /> :
                <Info size={16} />}
      </div>

      {/* content */}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-3">
          <p className="font-bold text-sm text-foreground leading-snug group-hover:text-primary transition-colors">{notif.title}</p>
          <TimeStamp date={notif.createdAt} />
        </div>
        <p className="text-sm text-foreground-muted leading-relaxed line-clamp-2">{notif.body}</p>
        
        {notif.projectId && !invitationId && (
          <p className="text-[10px] font-black uppercase tracking-widest text-primary/60 mt-2 flex items-center gap-1">
            <ArrowRight size={10} /> View Project Details
          </p>
        )}
      </div>

      {/* Action Buttons for Invitations */}
      {invitationId && (
        <div className="flex items-center gap-2 mt-4 md:mt-0">
          <button
            onClick={(e) => { e.stopPropagation(); onRespond(invitationId, "Accepted"); }}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
          >
            Approve
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onRespond(invitationId, "Rejected"); }}
            className="px-4 py-2 rounded-xl bg-foreground/5 text-foreground-muted border border-border text-[10px] font-black uppercase tracking-widest hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/20 transition-all active:scale-95"
          >
            Deny
          </button>
        </div>
      )}

      {/* unread ping */}
      {!notif.read && (
        <Dot color="bg-primary" />
      )}
    </div>
  );
};

/* Verification result card — shown to supplier/engineer after admin decision */
const VerificationCard = ({ notif }) => {
  const isApproved = notif.type === "verification_success";

  return (
    <div
      className={`relative flex gap-4 items-start p-5 rounded-2xl border transition-all duration-200 hover:shadow-md ${isApproved
          ? "bg-emerald-500/5 border-emerald-500/30"
          : "bg-rose-500/5 border-rose-500/30"
        }`}
    >
      {/* coloured left bar */}
      <div
        className={`absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full ${isApproved ? "bg-emerald-500" : "bg-rose-500"
          }`}
      />

      {/* icon */}
      <div
        className={`mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isApproved
            ? "bg-emerald-500/15 text-emerald-500"
            : "bg-rose-500/15 text-rose-500"
          }`}
      >
        {isApproved ? <ShieldCheck size={20} /> : <ShieldX size={20} />}
      </div>

      {/* content */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <p className="font-black text-sm text-foreground leading-snug">{notif.title}</p>
            <span
              className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${isApproved
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400"
                }`}
            >
              {isApproved ? "Approved" : "Rejected"}
            </span>
          </div>
          <TimeStamp date={notif.createdAt} />
        </div>
        <p className="text-sm text-foreground-muted leading-relaxed">{notif.body}</p>
      </div>

      {/* unread ping */}
      {!notif.read && (
        <Dot color={isApproved ? "bg-emerald-500" : "bg-rose-500"} />
      )}
    </div>
  );
};

/* Invitation card */
const InvitationCard = ({ inv, onRespond, onViewProfile }) => {
  const inviterName = inv.projectId?.user?.name || "A team member";
  const projectTitle = inv.projectId?.title || "New Project";
  const isPending = inv.status === "Pending";

  return (
    <div
      className={`relative flex flex-col lg:flex-row gap-5 p-5 rounded-2xl border transition-all duration-200 hover:shadow-md bg-card ${!inv.isRead ? "border-blue-500/30" : "border-border"
        }`}
    >
      {!inv.isRead && (
        <div className="absolute left-0 top-4 bottom-4 w-[3px] bg-blue-500 rounded-r-full" />
      )}

      {/* icon */}
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${inv.projectId?.user?.profilePicture ? 'bg-transparent' : 'bg-blue-500/10 text-blue-500'}`}>
        {inv.projectId?.user?.profilePicture ? (
          <img src={inv.projectId.user.profilePicture} alt={inviterName} className="w-full h-full rounded-xl object-cover border border-border" />
        ) : (
          <Briefcase size={18} />
        )}
      </div>

      {/* body */}
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-bold text-sm text-foreground">Project Collaboration Invite</p>
          {isPending && (
            <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
              Action Required
            </span>
          )}
        </div>

        <p className="text-sm text-foreground-muted leading-relaxed">
          <span
            className="font-semibold text-foreground cursor-pointer hover:text-primary transition-colors"
            onClick={() => onViewProfile(inv.projectId?.user?._id || inv.projectId?.user)}
          >
            {inviterName}
          </span>
          {" "}has invited you to join{" "}
          <span className="font-semibold text-primary">{projectTitle}</span>
          {" "}as a{" "}
          <span className="font-semibold text-foreground capitalize">
            {inv.role.replace("_", " ")}
          </span>.
        </p>

        <TimeStamp date={inv.createdAt} />
      </div>

      {/* actions */}
      <div className="flex items-center gap-2 lg:ml-2 shrink-0">
        {isPending ? (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); onRespond(inv._id, "Accepted"); }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider hover:bg-emerald-400 transition-colors active:scale-95"
            >
              <Check size={13} /> Accept
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onRespond(inv._id, "Rejected"); }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground/5 text-foreground-muted text-xs font-bold uppercase tracking-wider hover:bg-rose-500/10 hover:text-rose-500 border border-border transition-colors active:scale-95"
            >
              <X size={13} /> Decline
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-foreground/5 border border-border text-[11px] font-bold uppercase tracking-widest text-foreground-muted">
            <Eye size={12} /> {inv.status}
          </div>
        )}
      </div>
    </div>
  );
};

/* Purchase request card */
const PurchaseCard = ({ req, onNavigate, onViewProfile }) => (
  <div
    className={`relative flex flex-col lg:flex-row gap-5 items-start lg:items-center p-5 rounded-2xl border transition-all duration-200 hover:shadow-md bg-card ${!req.isRead ? "border-amber-500/30" : "border-border"
      }`}
  >
    {!req.isRead && (
      <div className="absolute left-0 top-4 bottom-4 w-[3px] bg-amber-500 rounded-r-full" />
    )}

    {/* icon */}
    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
      <ShoppingCart size={18} />
    </div>

    {/* body */}
    <div className="flex-1 min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-bold text-sm text-foreground">Procurement Alert</p>
        <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20">
          Pending Approval
        </span>
      </div>

      <p className="text-sm text-foreground-muted">
        Requisition for{" "}
        <span className="font-semibold text-foreground">{req.material}</span>
        {" · "}
        <span
          className="font-bold text-foreground cursor-pointer hover:text-primary transition-colors"
          onClick={() => onViewProfile(req.requesterId?._id || req.requesterId)}
        >
          {req.requesterId?.name || "Requesting Party"}
        </span>
        {" · "}
        <span className="font-bold text-emerald-500">
          NPR {req.totalAmount?.toLocaleString() || 0}
        </span>
      </p>

      <TimeStamp date={req.createdAt} />
    </div>

    {/* CTA */}
    <button
      onClick={onNavigate}
      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold uppercase tracking-wider hover:bg-amber-400 transition-colors active:scale-95 shrink-0"
    >
      Review <ArrowRight size={13} />
    </button>
  </div>
);

export default Notifications;