import React, { useState, useContext, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import { getAdminNavigation } from "../config/navigationConfig";
import {
  X,
  ChevronRight,
  ChevronDown,
  Lock,
  Unlock,
  LogOut,
  ShieldCheck
} from "lucide-react";
import Button from "../components/ui/Button.jsx";
import Modal from "../components/ui/Modal.jsx";
import Header from "../components/navbar/Header.jsx";

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SIDEBAR_W_OPEN = 240;
const SIDEBAR_W_CLOSED = 68;

const AdminLayout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  // Sidebar expansion & lock states (persisted in localStorage)
  const [isLocked, setIsLocked] = useState(() => {
    return localStorage.getItem("admin_sidebar_locked") === "true";
  });
  const [hoverOpen, setHoverOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Group collapse states
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const sidebarOpen = isLocked || hoverOpen;

  useEffect(() => {
    const handleToggle = () => setMobile(true);
    const handleLogoutTrigger = () => setShowLogoutModal(true);
    window.addEventListener("toggleMobileSidebar", handleToggle);
    window.addEventListener("triggerLogoutConfirmation", handleLogoutTrigger);
    return () => {
      window.removeEventListener("toggleMobileSidebar", handleToggle);
      window.removeEventListener("triggerLogoutConfirmation", handleLogoutTrigger);
    };
  }, []);

  const toggleLock = () => {
    const newLock = !isLocked;
    setIsLocked(newLock);
    localStorage.setItem("admin_sidebar_locked", String(newLock));
  };

  const toggleGroup = (groupName) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  const handleLogout = () => { setShowLogoutModal(true); };
  const confirmLogout = () => { logout(); navigate("/login"); };

  // Fetch administrative configurations
  const adminGroups = getAdminNavigation();

  const sidebarStyle = {
    width: sidebarOpen ? SIDEBAR_W_OPEN : SIDEBAR_W_CLOSED,
    transition: `width 400ms ${EASE}`,
    willChange: "width",
  };

  const labelStyle = {
    opacity: sidebarOpen ? 1 : 0,
    maxWidth: sidebarOpen ? 180 : 0,
    transform: sidebarOpen ? "translateX(0)" : "translateX(-8px)",
    transition: `opacity 0.25s ${EASE}, max-width 0.35s ${EASE}, transform 0.25s ${EASE}`,
    overflow: "hidden",
    whiteSpace: "nowrap",
    pointerEvents: "none",
  };

  const SidebarContent = ({ isExpanded, lblStyle, onNavigate, mobileClose }) => (
    <div className="flex flex-col h-full relative">
      {/* Logo */}
      <div className="flex items-center border-b border-border shrink-0 overflow-hidden" style={{ height: 64, padding: "0 18px" }}>
        <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-lg shadow-primary/30 active:scale-95 transition-all cursor-pointer" onClick={() => { navigate("/admin/dashboard"); onNavigate?.(); }}>
          <span className="text-white font-black text-xs tracking-wide">BM</span>
        </div>
        <span className="ml-3 font-black text-foreground tracking-tight text-base cursor-pointer" style={lblStyle} onClick={() => { navigate("/admin/dashboard"); onNavigate?.(); }}>
          Admin Panel
        </span>

        {/* Lock pin toggle */}
        {isExpanded && !mobileClose && (
          <button
            onClick={toggleLock}
            className="ml-auto text-foreground-muted hover:text-foreground p-1.5 rounded-lg hover:bg-foreground/5 transition-all hidden md:flex items-center justify-center active:scale-90 cursor-pointer"
            title={isLocked ? "Collapse & Unlock Sidebar" : "Pin Sidebar Expanded"}
          >
            {isLocked ? <Lock size={13} className="text-primary animate-pulse" /> : <Unlock size={13} />}
          </button>
        )}

        {mobileClose && (
          <button onClick={mobileClose} className="ml-auto text-foreground-muted hover:text-foreground p-1 rounded-lg hover:bg-foreground/5 transition-colors cursor-pointer">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Admin Control Center Tag */}
      <div className="overflow-hidden" style={{ ...lblStyle, maxWidth: isExpanded ? 240 : 0, padding: isExpanded ? "8px 18px 0" : "0" }}>
        <span className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-primary bg-primary/10 border border-primary/20 rounded-full px-2.5 py-1">
          <ShieldCheck size={9} /> Control Center
        </span>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto overflow-x-hidden scrollbar-thin">
        {adminGroups.map((group) => {
          const isCollapsed = collapsedGroups[group.groupName];
          return (
            <div key={group.groupName} className="space-y-1">
              
              {/* Group Title collapsible */}
              <div 
                onClick={() => isExpanded && toggleGroup(group.groupName)}
                className={`flex items-center justify-between px-2.5 py-1 text-foreground-muted select-none group/title ${
                  isExpanded ? "cursor-pointer hover:text-foreground" : ""
                }`}
              >
                <p className="text-[9px] font-black uppercase tracking-widest leading-none" style={{ opacity: isExpanded ? 0.45 : 0 }}>
                  {group.groupName}
                </p>
                {isExpanded && (
                  <span className="text-foreground-muted/40 group-hover/title:text-foreground-muted transition-colors">
                    {isCollapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
                  </span>
                )}
              </div>

              {/* Group Items */}
              {!isCollapsed && (
                <div className="space-y-0.5 animate-in fade-in duration-300">
                  {group.items.map((link) => {
                    const isActive = location.pathname === link.to;
                    return (
                      <button
                        key={link.to}
                        onClick={() => { navigate(link.to); onNavigate?.(); }}
                        title={!isExpanded ? link.name : ""}
                        className={`flex items-center w-full rounded-xl text-xs text-left relative group focus:outline-none transition-all duration-300 ${
                          isActive 
                            ? "bg-primary/10 text-primary font-bold shadow-sm" 
                            : "text-foreground-muted hover:text-foreground hover:bg-foreground/[0.03]"
                        }`}
                        style={{ padding: "9px 11px" }}
                      >
                        {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4.5 bg-primary rounded-r-full" />}
                        <span
                          className={`shrink-0 flex items-center justify-center transition-all duration-300 ${
                            isActive ? "text-primary scale-105" : "text-foreground-muted group-hover:text-foreground"
                          }`}
                          style={{ marginLeft: isActive ? 2 : 0 }}
                        >
                          {link.icon}
                        </span>
                        <span className="ml-3" style={lblStyle}>
                          {link.name}
                        </span>
                        <span style={{ ...lblStyle, maxWidth: isActive && isExpanded ? 12 : 0, opacity: isActive ? 1 : 0, marginLeft: "auto", flexShrink: 0 }}>
                          <span className="w-1.5 h-1.5 rounded-full bg-primary block shadow-sm shadow-primary/60" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

            </div>
          );
        })}
      </nav>

      {/* Footer / User info */}
      <div className="shrink-0 border-t border-border p-3 space-y-2 select-none bg-foreground/[0.005]">
        <div className="flex items-center rounded-xl overflow-hidden cursor-pointer hover:bg-foreground/[0.02] p-1.5 transition-all duration-300" onClick={() => { navigate("/admin/settings"); onNavigate?.(); }}>
          <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 overflow-hidden">
            {user?.profilePicture
              ? <img src={user.profilePicture} alt="" className="w-full h-full object-cover" />
              : <span className="text-primary font-black text-xs">{user?.name?.charAt(0)?.toUpperCase()}</span>
            }
          </div>
          <div className="ml-3 overflow-hidden" style={lblStyle}>
            <div className="flex items-center gap-1.5 leading-tight">
              <p className="font-semibold text-foreground text-xs truncate max-w-[120px]">{user?.name}</p>
              <div className="flex h-1.5 w-1.5 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
              </div>
            </div>
            <p className="text-[9px] font-bold text-foreground-muted uppercase tracking-widest truncate">admin • live</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          title={!isExpanded ? "Logout" : ""}
          className="flex items-center w-full rounded-xl text-rose-400 group focus:outline-none transition-colors"
          style={{ padding: "9px 12px" }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.06)"}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ""}
        >
          <span className="shrink-0 flex items-center justify-center transition-transform group-hover:-translate-x-0.5"><LogOut size={16} /></span>
          <span className="ml-3 text-xs font-semibold" style={lblStyle}>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile backdrop */}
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

      {/* Mobile drawer */}
      <div className="md:hidden">
        <aside
          style={{
            width: SIDEBAR_W_OPEN,
            position: "fixed", top: 0, left: 0, height: "100vh", zIndex: 50,
            transform: mobile ? "translateX(0)" : `translateX(-${SIDEBAR_W_OPEN}px)`,
            transition: `transform 0.4s ${EASE}`,
          }}
          className="bg-background/95 backdrop-blur-3xl border-r border-border flex flex-col shadow-2xl"
        >
          <SidebarContent
            isExpanded={true}
            lblStyle={{ opacity: 1, maxWidth: 180, transform: "translateX(0)", overflow: "hidden", whiteSpace: "nowrap" }}
            onNavigate={() => setMobile(false)}
            mobileClose={() => setMobile(false)}
          />
        </aside>
      </div>

      {/* Desktop sidebar */}
      <aside
        onMouseEnter={() => !isLocked && setHoverOpen(true)}
        onMouseLeave={() => !isLocked && setHoverOpen(false)}
        style={sidebarStyle}
        className="hidden md:flex fixed top-0 left-0 h-screen bg-background/90 backdrop-blur-3xl border-r border-border flex-col shadow-[4px_0_24px_rgba(0,0,0,0.25)] z-50 overflow-hidden"
      >
        <SidebarContent isExpanded={sidebarOpen} lblStyle={labelStyle} onNavigate={() => { }} />
      </aside>

      {/* Main content area — offset dynamically by sidebar width */}
      <div
        className="flex flex-col min-h-screen"
        style={{
          marginLeft: sidebarOpen ? SIDEBAR_W_OPEN : SIDEBAR_W_CLOSED,
          transition: `margin-left 400ms ${EASE}`,
        }}
      >
        <Header />
        <div className="flex-1 overflow-auto bg-background">
          <div className="p-6 md:p-8 max-w-7xl mx-auto w-full animate-in fade-in duration-500">
            {children}
          </div>
        </div>
      </div>

      <Modal
        title={
          <span className="flex items-center gap-2.5 text-rose-500 font-black">
            <LogOut size={18} className="shrink-0 animate-bounce" />
            <span>Confirm Sign Out</span>
          </span>
        }
        open={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        footer={(
          <div className="flex gap-2.5 justify-end w-full sm:w-auto">
            <Button
              variant="secondary"
              onClick={() => setShowLogoutModal(false)}
              className="px-4 py-2 cursor-pointer active:scale-95 text-xs font-bold transition-all rounded-xl"
            >
              Keep Session
            </Button>
            <Button
              variant="danger"
              onClick={confirmLogout}
              className="px-4 py-2 cursor-pointer active:scale-95 text-xs font-bold transition-all rounded-xl bg-rose-500 text-white hover:bg-rose-600 shadow-md shadow-rose-500/10"
            >
              Sign Out
            </Button>
          </div>
        )}
      >
        <p className="text-xs text-foreground-muted leading-relaxed font-medium">
          Are you sure you want to end your active session and sign out of the Admin Control Center? Any ongoing server processes or monitoring panels will need to be reloaded.
        </p>
      </Modal>
    </>
  );
};

export default AdminLayout;
