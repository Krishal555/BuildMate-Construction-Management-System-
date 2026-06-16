import React, { useState, useContext, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useNotifications } from "../../context/NotificationContext";
import { getDashboardNavigation } from "../../config/navigationConfig";
import {
  X,
  ChevronRight,
  ChevronDown,
  Lock,
  Unlock
} from "lucide-react";

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SIDEBAR_W_OPEN = 240;
const SIDEBAR_W_CLOSED = 68;

const DashboardSidebar = ({ onExpandChange }) => {
  const { user, viewMode } = useContext(AuthContext);
  const { totalUnread, unreadPurchCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  // Sidebar expansion & lock state (persisted in localStorage)
  const [isLocked, setIsLocked] = useState(() => {
    return localStorage.getItem("sidebar_locked") === "true";
  });
  const [hoverOpen, setHoverOpen] = useState(false);
  const [mobile, setMobile] = useState(false);

  // Group collapse states (persisted in session / state)
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const sidebarOpen = isLocked || hoverOpen;

  useEffect(() => {
    onExpandChange?.(sidebarOpen);
  }, [sidebarOpen, onExpandChange]);

  // Listen to mobile toggle trigger
  useEffect(() => {
    const handleToggle = () => setMobile(true);
    window.addEventListener("toggleMobileSidebar", handleToggle);
    return () => window.removeEventListener("toggleMobileSidebar", handleToggle);
  }, []);

  const toggleLock = () => {
    const newLock = !isLocked;
    setIsLocked(newLock);
    localStorage.setItem("sidebar_locked", String(newLock));
  };

  const toggleGroup = (groupName) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  // Get dynamic menu configs from centralized navigationConfig
  const navGroups = getDashboardNavigation(user);

  /* ─── Sidebar styling ─── */
  const sidebarStyle = {
    width: sidebarOpen ? SIDEBAR_W_OPEN : SIDEBAR_W_CLOSED,
    transition: `width 400ms ${EASE}`,
    willChange: "width",
  };

  /* ─── Label visibility transition ─── */
  const labelStyle = {
    opacity: sidebarOpen ? 1 : 0,
    maxWidth: sidebarOpen ? 180 : 0,
    transform: sidebarOpen ? "translateX(0)" : "translateX(-8px)",
    transition: sidebarOpen
      ? `opacity 0.15s ${EASE} 0.1s, transform 0.15s ${EASE} 0.1s, max-width 0.25s ${EASE}`
      : `opacity 0.08s ${EASE}, transform 0.08s ${EASE}, max-width 0.15s ${EASE}`,
    overflow: "hidden",
    whiteSpace: "nowrap",
    pointerEvents: "none",
  };

  const SidebarContentComponent = ({ isExpanded, lblStyle, onNavigate, mobileClose }) => (
    <div className="flex flex-col h-full relative">

      {/* Header / Logo branding */}
      <div
        className="flex items-center border-b border-border shrink-0 overflow-hidden select-none"
        style={{ height: 64, padding: "0 18px" }}
      >
        <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-lg shadow-primary/30 active:scale-95 transition-transform cursor-pointer" onClick={() => { navigate("/dashboard"); onNavigate?.(); }}>
          <span className="text-white font-black text-xs tracking-wide">BM</span>
        </div>
        <span
          className="ml-3 font-black text-foreground tracking-tight text-base cursor-pointer"
          style={lblStyle}
          onClick={() => { navigate("/dashboard"); onNavigate?.(); }}
        >
          BuildMate
        </span>

        {/* Lock / Unlock anchor button (Desktop only) */}
        {isExpanded && !mobileClose && (
          <button
            onClick={toggleLock}
            className="ml-auto text-foreground-muted hover:text-foreground p-1.5 rounded-lg hover:bg-foreground/5 transition-all hidden md:flex items-center justify-center active:scale-90 cursor-pointer"
            title={isLocked ? "Collapse & Unlock Sidebar" : "Pin Sidebar Expanded"}
          >
            {isLocked ? <Lock size={13} className="text-primary animate-pulse" /> : <Unlock size={13} />}
          </button>
        )}

        {/* Mobile drawer close */}
        {mobileClose && (
          <button
            onClick={mobileClose}
            className="ml-auto text-foreground-muted hover:text-foreground p-1 rounded-lg hover:bg-foreground/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Nav List grouped dynamically */}
      <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto overflow-x-hidden scrollbar-thin">
        {(Array.isArray(navGroups) ? navGroups : []).map((group = {}) => {
          const groupName = group.groupName || "";
          const isCollapsed = collapsedGroups[groupName];
          let items = Array.isArray(group.items) ? group.items : [];
          // If supplier switched to client view, hide supplier-only links
          if (user?.role === 'supplier' && viewMode === 'client') {
            items = items.filter(it => {
              const to = String(it?.to || "").toLowerCase();
              const name = String(it?.name || "").toLowerCase();
              if (to.includes('/dashboard/supplier') || to.includes('/supplier') ) return false;
              if (name.includes('my orders') || name.includes('my material shop') ) return false;
              return true;
            });
          }
          return (
            <div key={groupName} className="space-y-1">

              {/* Collapsible Group Subtitle */}
              <div
                onClick={() => isExpanded && toggleGroup(group.groupName)}
                className={`flex items-center justify-between px-2.5 py-1 text-foreground-muted select-none group/title ${isExpanded ? "cursor-pointer hover:text-foreground" : ""
                  }`}
              >
                <p
                  className="text-[9px] font-black uppercase tracking-widest transition-opacity leading-none"
                  style={{ opacity: isExpanded ? 0.45 : 0 }}
                >
                  {group.groupName}
                </p>
                {isExpanded && (
                  <span className="text-foreground-muted/40 group-hover/title:text-foreground-muted transition-colors">
                    {isCollapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
                  </span>
                )}
              </div>

              {/* Group Items list */}
              {!isCollapsed && (
                <div className="space-y-0.5 animate-in fade-in duration-300">
                  {items.map((link) => {
                    const isActive = link.to.includes("tab=")
                      ? (location.pathname + location.search).includes(link.to)
                      : (location.pathname === link.to && !location.search.includes("tab=requests") && !location.search.includes("tab=rates"));

                    // Direct dynamic count mapping from useNotifications()
                    let liveBadgeCount = 0;
                    if (link.hasBadge === "totalUnread") liveBadgeCount = totalUnread;
                    else if (link.name.toLowerCase().includes("receipt")) liveBadgeCount = unreadPurchCount;

                    return (
                      <button
                        key={link.to}
                        onClick={() => { navigate(link.to); onNavigate?.(); }}
                        title={!isExpanded ? link.name : ""}
                        className={`flex items-center w-full rounded-xl text-xs text-left relative group focus:outline-none transition-all duration-200 cursor-pointer active:scale-[0.98] ${isActive
                            ? "bg-foreground/5 text-foreground font-bold shadow-[0_1px_2px_rgba(0,0,0,0.02)] border border-border/40"
                            : "text-foreground-muted hover:text-foreground hover:bg-foreground/[0.03] border border-transparent"
                          }`}
                        style={{ padding: "9px 11px" }}
                      >
                        {/* Selected Indicator line removed for cleaner pill design */}
                        {isActive && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-primary rounded-r-full hidden" />
                        )}

                        {/* Icon capsule */}
                        <span
                          className={`shrink-0 flex items-center justify-center transition-all duration-200 group-hover:scale-110 ${isActive ? "text-foreground scale-105" : "text-foreground-muted group-hover:text-foreground"
                            }`}
                          style={{ marginLeft: isActive ? 2 : 0 }}
                        >
                          {link.icon}
                        </span>

                        {/* Label name */}
                        <span
                          className="ml-3"
                          style={lblStyle}
                        >
                          {link.name}
                        </span>

                        {/* Live Unread notifications indicator */}
                        {liveBadgeCount > 0 && (
                          <span
                            className={`ml-auto flex items-center justify-center min-w-[18px] h-[18px] rounded-full text-white text-[9px] font-black px-1 shadow-md shrink-0 transition-transform ${link.name.toLowerCase().includes("receipt")
                                ? "bg-amber-500 shadow-amber-500/10 text-black"
                                : "bg-primary shadow-primary/20 animate-pulse"
                              }`}
                            style={{
                              transform: !isExpanded ? 'translate(-8px, -11px)' : 'none',
                              position: !isExpanded ? 'absolute' : 'relative'
                            }}
                          >
                            {liveBadgeCount}
                          </span>
                        )}

                        {/* Direct static feature tag (AI / NEW) */}
                        {link.badge && isExpanded && (
                          <span
                            className={`ml-auto flex items-center justify-center text-[9px] font-black px-1.5 py-0.5 rounded-md leading-none ${link.badge === 'AI'
                                ? 'bg-violet-500/10 text-violet-400 border border-violet-500/10'
                                : 'bg-orange-500/10 text-orange-400 border border-orange-500/10'
                              }`}
                          >
                            {link.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

            </div>
          );
        })}
      </nav>

    </div>
  );

  return (
    <>
      {/* Mobile background overlay backdrop */}
      <div
        onClick={() => setMobile(false)}
        style={{
          position: "fixed", inset: 0, zIndex: 40,
          background: "rgba(0,0,0,0.5)",
          backdropFilter: "blur(5px)",
          opacity: mobile ? 1 : 0,
          pointerEvents: mobile ? "auto" : "none",
          transition: `opacity 0.4s ${EASE}`,
        }}
      />

      {/* Mobile sliding navigation drawer */}
      <div className="md:hidden">
        <aside
          style={{
            width: SIDEBAR_W_OPEN,
            position: "fixed",
            top: 0, left: 0,
            height: "100vh",
            zIndex: 50,
            transform: mobile ? "translateX(0)" : `translateX(-${SIDEBAR_W_OPEN}px)`,
            transition: `transform 0.4s ${EASE}`,
          }}
          className="bg-background/95 backdrop-blur-3xl border-r border-border flex flex-col shadow-2xl"
        >
          <SidebarContentComponent
            isExpanded={true}
            lblStyle={{ opacity: 1, maxWidth: 180, transform: "translateX(0)", overflow: "hidden", whiteSpace: "nowrap" }}
            onNavigate={() => setMobile(false)}
            mobileClose={() => setMobile(false)}
          />
        </aside>
      </div>

      {/* Desktop collapsible hover/lock sidebar layout */}
      <aside
        onMouseEnter={() => !isLocked && setHoverOpen(true)}
        onMouseLeave={() => !isLocked && setHoverOpen(false)}
        style={sidebarStyle}
        className="hidden md:flex fixed top-0 left-0 h-screen bg-background/90 backdrop-blur-3xl border-r border-border flex-col shadow-[4px_0_24px_rgba(0,0,0,0.25)] z-50 overflow-hidden"
      >
        <SidebarContentComponent
          isExpanded={sidebarOpen}
          lblStyle={labelStyle}
          onNavigate={() => { }}
        />
      </aside>
    </>
  );
};

export default DashboardSidebar;
