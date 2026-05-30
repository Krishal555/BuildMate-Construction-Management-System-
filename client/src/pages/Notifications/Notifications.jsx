import React, { useState, useEffect, useContext, useRef } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useUserProfile } from "../../context/UserProfileContext.jsx";
import { useNotifications } from "../../context/NotificationContext";
import { respondToInvitation } from "../../services/dashboardService";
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

const formatTimeAgo = (date) => {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

const getDaySection = (date) => {
  const created = new Date(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (created.toDateString() === today.toDateString()) return "Today";
  if (created.toDateString() === yesterday.toDateString()) return "Yesterday";
  return created.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const TimeStamp = ({ date }) => (
  <span className="flex items-center gap-1.5 text-[11px] font-medium text-foreground-muted tabular-nums">
    <Clock size={11} />
    {formatTimeAgo(date)}
  </span>
);

const PriorityBadge = ({ priority }) => {
  const classes = {
    critical: "bg-rose-500/10 text-rose-500 border border-rose-500/20",
    high: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
    medium: "bg-primary/10 text-primary border border-primary/20",
    low: "bg-foreground/5 text-foreground-muted border border-border",
  };
  return (
    <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${classes[priority] || classes.medium}`}>
      {priority || "medium"}
    </span>
  );
};

/* ─── main component ─── */
const Notifications = () => {
  const { user } = useContext(AuthContext);
  const { viewProfile } = useUserProfile();
  const navigate = useNavigate();

  const {
    loading,
    generalNotifications,
    invitations,
    purchaseRequests,
    unreadGenCount,
    unreadInvCount,
    unreadPurchCount,
    totalUnread,
    fetchAllNotifications,
    markAllRead,
    markSingleAsRead
  } = useNotifications();

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const autoMarkedRef = useRef(false);

  useEffect(() => {
    if (autoMarkedRef.current) return;
    if (!generalNotifications.some((n) => !n.read)) return;
    const t = setTimeout(async () => {
      try {
        await markAllRead();
        autoMarkedRef.current = true;
      } catch (e) { console.error(e); }
    }, 2000);
    return () => clearTimeout(t);
  }, [generalNotifications.length, markAllRead]);

  const handleMarkRead = async () => {
    try {
      await markAllRead();
      setSuccessMsg("All activities marked as read.");
    } catch (e) { console.error(e); }
  };

  const handleInviteResponse = async (id, status) => {
    try {
      const token = localStorage.getItem("token");
      await respondToInvitation(token, id, status);
      setSuccessMsg(`Invitation ${status.toLowerCase()} successfully.`);
      fetchAllNotifications(true);
    } catch (err) {
      setError(err.message || "Failed to update invitation.");
    }
  };

  /* ─── derived activity feed ─── */
  const allActivity = React.useMemo(() => {
    const combined = [
      ...invitations.map(i => ({ ...i, activityType: 'invitation', title: 'Collaboration Invite' })),
      ...purchaseRequests.map(p => ({ ...p, activityType: 'purchase', title: 'Procurement Alert' })),
      ...generalNotifications.map(n => ({ ...n, activityType: 'general' }))
    ];
    return combined.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [invitations, purchaseRequests, generalNotifications]);

  const groupedActivity = React.useMemo(() => {
    return allActivity.reduce((groups, item) => {
      const section = getDaySection(item.createdAt);
      if (!groups[section]) groups[section] = [];
      groups[section].push(item);
      return groups;
    }, {});
  }, [allActivity]);

  const isPaymentNotification = (item) => {
    const lowerTitle = (item.title || "").toLowerCase();
    const lowerBody = (item.body || "").toLowerCase();
    const hasRequestId = Boolean(item.metadata?.requestId || item.metadata?.paymentRequestId || item.requestId);
    const hasPaymentEvent = item.event?.toString().toLowerCase().includes("payment");
    const paymentKeywords = ["payment", "paid", "pay", "invoice", "cash payment", "payment request"];

    return hasRequestId || hasPaymentEvent || paymentKeywords.some(keyword => lowerTitle.includes(keyword) || lowerBody.includes(keyword));
  };

  const resolveNotificationRoute = (item) => {
    if (item.activityType === 'invitation') {
      return item.status === 'Accepted' && item.projectId?._id
        ? `/dashboard/projects/${item.projectId._id}`
        : "/dashboard/notifications";
    }

    if (item.activityType === 'purchase' || isPaymentNotification(item)) {
      return "/dashboard/global-resources?tab=requests";
    }

    if (item.activityType === 'general') {
      if (item.projectId && user?.role === 'supplier') {
        return "/dashboard/supplier-marketplace";
      }

      if (item.projectId) {
        const pid = item.projectId._id || item.projectId;
        let tab = 'overview';

        if (item.event === 'MATERIAL_UPDATE' || item.event === 'MATERIAL_ADDITION' || item.event === 'MATERIAL_REMOVAL') tab = 'materials';
        if (item.event === 'DAILY_LOG_CREATED' || item.event === 'SITE_LOG_CREATED' || item.event === 'SITE_LOG_FEEDBACK') tab = 'tracking';
        if (item.event?.includes('SURVEY')) tab = 'survey';
        if (item.event?.includes('DESIGN')) tab = 'design';
        if (item.event?.includes('LEGAL')) tab = 'legal';
        if (item.event?.includes('INSPECTION')) tab = 'inspection';
        if (item.event?.includes('TASK') || item.event === 'TASK_CREATED' || item.event === 'TASK_COMPLETED') tab = 'overview';
        if (item.event?.includes('DOCUMENT')) tab = 'documents';
        if (item.event?.includes('BOQ')) tab = 'costs';

        return `/dashboard/projects/${pid}?tab=${tab}`;
      }

      if (item.event === 'VERIFICATION_SUCCESS' || item.event === 'VERIFICATION_REJECTED') {
        return user?.role === 'supplier'
          ? '/dashboard/global-resources'
          : '/dashboard/suppliers';
      }
    }

    return '/dashboard/notifications';
  };

  const handleNotificationClick = (item) => {
    if (item.activityType === 'general') {
      markSingleAsRead(item._id);
    }

    navigate(resolveNotificationRoute(item));
  };

  /* ─── derived counts ─── */
  const hasAny = allActivity.length > 0;

  const tabs = [
    { id: "all", label: "All Activity", icon: Bell, count: totalUnread },
    { id: "invites", label: "Invitations", icon: Briefcase, count: unreadInvCount },
    { id: "purchases", label: "Procurement", icon: ShoppingCart, count: unreadPurchCount },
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
        <div className="space-y-6">
          {activeTab === "all" ? (
            Object.entries(groupedActivity).map(([section, items], sectionIndex) => (
              <div key={section} className="space-y-3">
                <div className="px-4 py-2 rounded-2xl border border-border bg-foreground/5 text-[11px] font-black uppercase tracking-[0.22em] text-foreground-muted">
                  {section}
                </div>
                <div className="space-y-3">
                  {items.map((item, idx) => (
                    <div
                      key={item._id + '-' + (item.activityType || idx)}
                      className="animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both cursor-pointer"
                      style={{ animationDelay: `${sectionIndex * 60 + idx * 30 + 100}ms` }}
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
                  ))}
                </div>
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
          <div className="space-y-1">
            <p className="font-bold text-sm text-foreground leading-snug group-hover:text-primary transition-colors">{notif.title}</p>
            <PriorityBadge priority={notif.priority} />
          </div>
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