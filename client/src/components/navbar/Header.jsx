import React, { useState, useEffect, useRef, useContext } from "react";
import { useNotifications } from "../../context/NotificationContext";
import { AuthContext } from "../../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { usePermissions } from "../../hooks/usePermissions.js";
import {
  Bell,
  Check,
  Trash2,
  ExternalLink,
  Menu,
  Briefcase,
  ShoppingCart,
  Info,
  Clock,
  ShieldCheck,
  AlertTriangle,
  User,
  Inbox,
  Moon,
  Sun,
  Search,
  Settings,
  LogOut,
  Sparkles,
  Command,
  Plus
} from "lucide-react";
import Breadcrumbs from "../ui/Breadcrumbs";

// Local "time ago" formatting helper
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

const Header = () => {
  const { user, logout, switchMode, viewMode, toggleViewMode } = useContext(AuthContext);
  const { getAllowedModes } = usePermissions();
  const {
    generalNotifications,
    invitations,
    purchaseRequests,
    totalUnread,
    markAllRead,
    markSingleAsRead,
    clearAll
  } = useNotifications();

  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);
  const profileRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [isDarkMode, setIsDarkMode] = useState(document.documentElement.classList.contains("dark"));
  const allowedModes = getAllowedModes();

  const handleModeSwitch = async (mode) => {
    if (mode === (user?.activeMode || user?.role || "client")) return;
    const res = await switchMode(mode);
    if (res?.success) setProfileOpen(false);
  };

  // Toggle Dark Mode
  const toggleDarkMode = () => {
    const isDarkNow = document.documentElement.classList.toggle("dark");
    setIsDarkMode(isDarkNow);
    localStorage.setItem("theme", isDarkNow ? "dark" : "light");
  };

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleMobileSidebar = () => {
    window.dispatchEvent(new CustomEvent("toggleMobileSidebar"));
  };

  const triggerSearch = () => {
    window.dispatchEvent(new CustomEvent("openCommandPalette"));
  };

  // Combined activity feed for dropdown
  const combinedActivity = React.useMemo(() => {
    const combined = [
      ...generalNotifications.map(n => ({ ...n, activityType: 'general' })),
      ...invitations.map(i => ({ ...i, activityType: 'invitation', title: 'Collaboration Invite', body: `${i.projectId?.user?.name || 'A team member'} has invited you to join "${i.projectId?.title || 'New Project'}" as a ${i.role?.replace('_', ' ')}.` })),
      ...purchaseRequests.map(p => ({ ...p, activityType: 'purchase', title: 'Procurement Alert', body: `Requisition pending for "${p.material}" of NPR ${p.totalAmount?.toLocaleString() || 0}.` }))
    ];
    return combined.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [generalNotifications, invitations, purchaseRequests]);

  // Filter activities based on active tab
  const filteredActivity = React.useMemo(() => {
    if (activeTab === "unread") {
      return combinedActivity.filter(a =>
        (a.activityType === 'general' && !a.read) ||
        (a.activityType === 'invitation' && a.status === 'Pending' && !a.isRead) ||
        (a.activityType === 'purchase' && a.status === 'Pending' && !a.isRead)
      );
    }
    if (activeTab === "invites") {
      return combinedActivity.filter(a => a.activityType === 'invitation');
    }
    if (activeTab === "purchases") {
      return combinedActivity.filter(a => a.activityType === 'purchase');
    }
    return combinedActivity;
  }, [combinedActivity, activeTab]);

  const isPaymentNotification = (item) => {
    const lowerTitle = (item.title || "").toLowerCase();
    const lowerBody = (item.body || "").toLowerCase();
    const hasRequestId = Boolean(item.metadata?.requestId || item.metadata?.paymentRequestId || item.requestId);
    const hasPaymentEvent = item.event?.toString().toLowerCase().includes("payment");
    const paymentKeywords = ["payment", "paid", "pay", "invoice", "cash payment", "payment request"];

    return hasRequestId || hasPaymentEvent || paymentKeywords.some(keyword => lowerTitle.includes(keyword) || lowerBody.includes(keyword));
  };

  const handleNotificationClick = (item) => {
    setIsOpen(false);

    // Mark as read immediately on click
    if (item.activityType === 'general') {
      markSingleAsRead(item._id);
    }

    if (item.activityType === 'invitation') {
      navigate('/dashboard/notifications');
      return;
    }

    if (item.activityType === 'purchase' || isPaymentNotification(item)) {
      navigate('/dashboard/global-resources?tab=requests');
      return;
    }

    if (item.projectId && user?.role === 'supplier') {
      navigate('/dashboard/supplier-marketplace');
      return;
    }

    if (item.projectId) {
      const pid = item.projectId._id || item.projectId;
      let targetTab = "overview";
      if (item.event === "MATERIAL_UPDATE" || item.event === "MATERIAL_ADDITION" || item.event === "MATERIAL_REMOVAL") targetTab = "materials";
      if (item.event === "DAILY_LOG_CREATED" || item.event === "SITE_LOG_CREATED" || item.event === "SITE_LOG_FEEDBACK") targetTab = "tracking";
      if (item.event?.includes("SURVEY")) targetTab = "survey";
      if (item.event?.includes("DESIGN")) targetTab = "design";
      if (item.event?.includes("LEGAL")) targetTab = "legal";
      if (item.event?.includes("INSPECTION")) targetTab = "inspection";
      if (item.event?.includes("DOCUMENT")) targetTab = "documents";
      if (item.event?.includes("BOQ")) targetTab = "costs";

      navigate(`/dashboard/projects/${pid}?tab=${targetTab}`);
    }
  };

  // Icon selector based on type
  const getNotificationIcon = (item) => {
    if (item.activityType === 'invitation') return <Briefcase className="text-blue-500" size={14} />;
    if (item.activityType === 'purchase') return <ShoppingCart className="text-amber-500" size={14} />;

    if (item.type === "error") return <AlertTriangle className="text-rose-500" size={14} />;
    if (item.type === "success" || item.type === "verification_success") return <ShieldCheck className="text-emerald-500" size={14} />;

    return <Info className="text-primary" size={14} />;
  };

  const getUnreadDotColor = (item) => {
    if (item.activityType === 'general' && !item.read) return "bg-primary";
    if (item.activityType === 'invitation' && item.status === 'Pending' && !item.isRead) return "bg-blue-500";
    if (item.activityType === 'purchase' && item.status === 'Pending' && !item.isRead) return "bg-amber-500";
    return null;
  };

  // Generate readable breadcrumbs based on URL path
  const getBreadcrumbs = () => {
    const paths = location.pathname.split("/").filter(p => p && p !== "dashboard");
    if (paths.length === 0) return "Overview";
    return paths.map(p => p.charAt(0).toUpperCase() + p.slice(1).replace("-", " ")).join(" / ");
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-background/80 backdrop-blur-xl border-b border-border px-6 py-3 flex items-center justify-between transition-all duration-300">

      {/* LEFT: Branding/Breadcrumb & Mobile Hamburger */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleMobileSidebar}
          className="md:hidden flex items-center justify-center p-2 rounded-xl text-foreground hover:bg-foreground/5 hover:text-primary transition-all active:scale-95 cursor-pointer animate-in fade-in"
          aria-label="Toggle Navigation Sidebar"
        >
          <Menu size={20} />
        </button>

        <div className="hidden sm:flex items-center">
          <Breadcrumbs className="mb-0" />
        </div>
      </div>

      {/* CENTER / RIGHT: Search Workspace Box */}
      <div className="flex-1 max-w-sm mx-4 hidden md:block">
        <button
          onClick={triggerSearch}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-border bg-foreground/[0.015] hover:bg-foreground/[0.035] text-foreground-muted hover:text-foreground text-xs font-semibold transition-all cursor-pointer shadow-sm select-none"
        >
          <div className="flex items-center gap-2">
            <Search size={13} className="text-foreground-muted" />
            <span>Search Workspace...</span>
          </div>
          <div className="flex items-center gap-0.5 font-mono text-[9px] font-black text-foreground-muted/65">
            <span>CTRL</span>
            <span>+</span>
            <span>K</span>
          </div>
        </button>
      </div>

      {/* RIGHT: Quick Controls & Notification Panel */}
      <div className="flex items-center gap-3">

        {/* Mobile Search Button */}
        <button
          onClick={triggerSearch}
          className="md:hidden w-9 h-9 rounded-xl flex items-center justify-center text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all cursor-pointer"
          title="Search"
        >
          <Search size={17} />
        </button>

        {/* Quick Actions Add button (PM / Contractors) */}
        {["pm", "contractor"].includes(user?.role) && (
          <button
            onClick={() => navigate("/dashboard/projects/create")}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
            title="Create New Project"
          >
            <Plus size={14} /> <span>New Project</span>
          </button>
        )}

        {/* Dark Mode toggle */}
        <button
          onClick={toggleDarkMode}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all cursor-pointer"
          title="Toggle Theme"
        >
          {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* Supplier view-mode toggle moved into profile dropdown */}

        {/* Animated Bell and Dropdown Container */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`relative w-9 h-9 rounded-xl flex items-center justify-center text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all cursor-pointer ${isOpen ? "bg-foreground/5 text-foreground" : ""
              }`}
            aria-label="Notifications"
          >
            <Bell
              size={18}
              className={`${totalUnread > 0 ? "animate-bounce" : ""
                } transition-transform`}
            />
            {totalUnread > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary text-[9px] font-black text-white px-1 shadow-lg shadow-primary/30 animate-pulse">
                {totalUnread}
              </span>
            )}
          </button>

          {/* Social-Media Quality Floating Dropdown Panel */}
          {isOpen && (
            <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl border border-border bg-card shadow-[0_20px_50px_rgba(0,0,0,0.15)] overflow-hidden z-50 animate-in fade-in slide-in-from-top-3 duration-300">

              {/* Header */}
              <div className="p-4 border-b border-border bg-foreground/[0.01] flex items-center justify-between">
                <div>
                  <h3 className="font-black text-sm text-foreground">Notifications</h3>
                  <p className="text-[10px] text-foreground-muted font-medium mt-0.5">
                    You have {totalUnread} unread events
                  </p>
                </div>
                {totalUnread > 0 && (
                  <button
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-foreground-muted hover:text-primary transition-colors cursor-pointer"
                  >
                    <Check size={11} /> Mark all read
                  </button>
                )}
              </div>

              {/* Filtering tabs */}
              <div className="flex border-b border-border/60 bg-foreground/[0.005] px-2 py-1">
                {["all", "unread", "invites", "purchases"].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${activeTab === tab
                        ? "bg-primary/10 text-primary"
                        : "text-foreground-muted hover:text-foreground hover:bg-foreground/5"
                      }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Notification Items List */}
              <div className="max-h-[360px] overflow-y-auto divide-y divide-border/60">
                {filteredActivity.length > 0 ? (
                  filteredActivity.slice(0, 10).map((item) => {
                    const unreadColor = getUnreadDotColor(item);
                    return (
                      <div
                        key={item._id}
                        onClick={() => handleNotificationClick(item)}
                        className={`flex gap-3 p-4 items-start hover:bg-foreground/[0.02] cursor-pointer transition-all duration-300 relative group ${unreadColor ? "bg-primary/2" : ""
                          }`}
                      >
                        {/* Status unread left bar */}
                        {unreadColor && (
                          <div className={`absolute left-0 top-3 bottom-3 w-[2.5px] ${unreadColor} rounded-r-full`} />
                        )}

                        {/* Icon slot */}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-foreground/5 border border-border/40`}>
                          {getNotificationIcon(item)}
                        </div>

                        {/* Text details */}
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-xs text-foreground group-hover:text-primary transition-colors truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-foreground-muted mt-0.5 leading-snug line-clamp-2">
                            {item.body}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-foreground-muted mt-2">
                            <Clock size={10} />
                            {formatTimeAgo(item.createdAt)}
                          </div>
                        </div>

                        {/* Unread indicator dot */}
                        {unreadColor && (
                          <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${unreadColor}`} />
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 px-4 gap-3">
                    <div className="w-10 h-10 rounded-full bg-foreground/5 flex items-center justify-center text-foreground-muted">
                      <Inbox size={18} />
                    </div>
                    <p className="text-xs font-bold text-foreground">You are all caught up!</p>
                  </div>
                )}
              </div>

              {/* Footer Panel CTA */}
              <div className="p-3 border-t border-border bg-foreground/[0.01] flex items-center gap-2">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate(user?.role === "admin" ? "/admin/notifications" : "/dashboard/notifications");
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-foreground/5 hover:bg-primary/10 hover:text-primary text-xs font-bold uppercase tracking-wider text-foreground transition-all cursor-pointer active:scale-[0.98]"
                >
                  Notification Center <ExternalLink size={12} />
                </button>
                <button
                  onClick={clearAll}
                  className="p-2 rounded-xl bg-foreground/5 hover:bg-rose-500/10 hover:text-rose-500 text-foreground-muted transition-all cursor-pointer"
                  title="Clear all history"
                >
                  <Trash2 size={14} />
                </button>
              </div>

            </div>
          )}
        </div>

        {/* INTERACTIVE USER PROFILE DROPDOWN */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className={`flex items-center gap-2 pl-2 border-l border-border hover:opacity-85 active:scale-95 transition-all cursor-pointer ${profileOpen ? "opacity-80" : ""
              }`}
            aria-label="Profile Menu"
          >
            <div className="w-8 h-8 rounded-full border border-border bg-primary/10 flex items-center justify-center overflow-hidden">
              {user?.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User size={15} className="text-primary" />
              )}
            </div>
            <div className="hidden md:block leading-none text-left">
              <p className="text-xs font-bold text-foreground truncate max-w-[80px]">
                {user?.name?.split(" ")[0]}
              </p>
              <span className="text-[9px] font-black uppercase text-primary tracking-widest mt-0.5 block">
                {user?.activeMode || user?.role}
              </span>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-3 w-56 rounded-2xl border border-border bg-card shadow-[0_20px_50px_rgba(0,0,0,0.15)] overflow-hidden z-50 animate-in fade-in slide-in-from-top-3 duration-200">
              {/* Profile Card Header */}
              <div className="p-4 border-b border-border bg-foreground/[0.01]">
                <p className="text-xs font-bold text-foreground truncate">{user?.name}</p>
                <p className="text-[10px] text-foreground-muted truncate mt-0.5">{user?.email}</p>
                <span className="inline-flex mt-2 text-[9px] font-black uppercase tracking-widest text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md">
                  {user?.activeMode || user?.role} Space
                </span>
              </div>

              {/* Action options */}
              <div className="p-1.5 space-y-0.5">
                {allowedModes.length > 1 && (
                  <div className="px-2 py-1.5">
                    <p className="px-1 pb-1.5 text-[9px] font-black uppercase tracking-widest text-foreground-muted">Mode</p>
                    <div className="grid grid-cols-2 gap-1">
                      {allowedModes.map((mode) => (
                        <button
                          key={mode}
                          onClick={() => handleModeSwitch(mode)}
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wide transition-all ${mode === (user?.activeMode || user?.role)
                              ? "bg-primary/10 text-primary border border-primary/20"
                              : "text-foreground-muted hover:text-foreground hover:bg-foreground/5 border border-transparent"
                            }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {/* Frontend view toggle removed — pages implement mode switch individually */}
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/dashboard/settings");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all cursor-pointer"
                >
                  <Settings size={14} /> Account Settings
                </button>
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    triggerSearch();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all cursor-pointer"
                >
                  <Command size={14} /> Command Palette (⌘K)
                </button>
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    toggleDarkMode();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all cursor-pointer"
                >
                  {isDarkMode ? <Sun size={14} /> : <Moon size={14} />} {isDarkMode ? "Light Mode" : "Dark Mode"}
                </button>
              </div>

              {/* Logout button */}
              <div className="p-1.5 border-t border-border bg-foreground/[0.01]">
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    window.dispatchEvent(new Event("triggerLogoutConfirmation"));
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition-all cursor-pointer"
                >
                  <LogOut size={14} /> Logout
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

    </header>
  );
};

export default Header;
