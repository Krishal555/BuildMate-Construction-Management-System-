import React, { useState, useContext, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext";
import {
  Home,
  FolderOpen,
  Box,
  Truck,
  Receipt,
  Wrench,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  PieChart,
  UserPlus,
  Check,
  Bell
} from "lucide-react";
import { getUserInvitations, respondToInvitation } from "../../services/dashboardService.js";

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SIDEBAR_W_OPEN = 240;
const SIDEBAR_W_CLOSED = 64;

const AdminSidebar = ({ user, onExpandChange }) => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);

  const links = [
    { name: "Dashboard", to: "/dashboard", icon: <Home size={19} /> },
    { name: "Projects", to: "/dashboard/projects", icon: <FolderOpen size={19} /> },
    { name: "Notifications", to: "/dashboard/notifications", icon: <Bell size={19} /> },
    { name: "Suppliers", to: "/dashboard/suppliers", icon: <Truck size={19} /> },
    { name: "Admin Center", to: "/dashboard/admin-resources", icon: <ShieldCheck size={19} /> },
    { name: "Settings", to: "/dashboard/settings", icon: <Settings size={19} /> },
  ];

  const expand = (val) => {
    setOpen(val);
    onExpandChange?.(val);
  };

  const handleLogout = () => { logout(); navigate("/login"); };

  const sidebarStyle = {
    width: open ? SIDEBAR_W_OPEN : SIDEBAR_W_CLOSED,
    transition: `width 0.6s ${EASE}`,
    willChange: "width",
  };

  const labelStyle = {
    opacity: open ? 1 : 0,
    maxWidth: open ? 180 : 0,
    transform: open ? "translateX(0)" : "translateX(-10px)",
    transition: `opacity 0.35s ${EASE}, max-width 0.45s ${EASE}, transform 0.35s ${EASE}`,
    overflow: "hidden",
    whiteSpace: "nowrap",
    pointerEvents: "none",
  };

  return (
    <>
      {/* Mobile header */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-background/90 backdrop-blur-xl flex items-center px-5 z-50 border-b border-border shadow-lg">
        <button
          onClick={() => setMobile(true)}
          className="text-foreground hover:text-primary transition-colors p-2 rounded-xl hover:bg-foreground/5"
          aria-label="Open Menu"
        >
          <Menu size={22} />
        </button>
        <span className="ml-4 font-black text-foreground tracking-tight text-lg">
          BuildMate <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-md ml-1">ADMIN</span>
        </span>
      </header>

      {/* Mobile backdrop */}
      <div
        onClick={() => setMobile(false)}
        style={{
          position: "fixed", inset: 0, zIndex: 40,
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(4px)",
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
            position: "fixed",
            top: 0, left: 0,
            height: "100vh",
            zIndex: 50,
            transform: mobile ? "translateX(0)" : `translateX(-${SIDEBAR_W_OPEN}px)`,
            transition: `transform 0.45s ${EASE}`,
          }}
          className="bg-background/95 backdrop-blur-3xl border-r border-border flex flex-col shadow-2xl"
        >
          <SidebarInner
            user={user}
            links={links}
            location={location}
            isExpanded={true}
            labelStyle={{ opacity: 1, maxWidth: 180, transform: "translateX(0)", overflow: "hidden", whiteSpace: "nowrap" }}
            navigate={navigate}
            onNavigate={() => setMobile(false)}
            onLogout={handleLogout}
            mobileClose={() => setMobile(false)}
            isAdmin
          />
        </aside>
      </div>

      {/* Desktop sidebar */}
      <aside
        onMouseEnter={() => expand(true)}
        onMouseLeave={() => expand(false)}
        style={sidebarStyle}
        className="hidden md:flex fixed top-0 left-0 h-screen bg-background/90 backdrop-blur-3xl border-r border-border flex-col shadow-[4px_0_24px_rgba(0,0,0,0.2)] z-50 overflow-hidden"
      >
        <SidebarInner
          user={user}
          links={links}
          location={location}
          isExpanded={open}
          labelStyle={labelStyle}
          navigate={navigate}
          onNavigate={() => { }}
          onLogout={handleLogout}
          isAdmin
        />
      </aside>
    </>
  );
};

const SidebarInner = ({ user, links, location, isExpanded, labelStyle, navigate, onNavigate, onLogout, mobileClose, isAdmin }) => {
  const S = "cubic-bezier(0.23, 1, 0.32, 1)";
  const [inviteCount, setInviteCount] = useState(0);

  const socket = useSocket();

  useEffect(() => {
    const fetchInviteCount = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const res = await getUserInvitations(token);
        const pendingCount = res.invitations?.filter(i => i.status === "Pending").length || 0;
        setInviteCount(pendingCount);
      } catch (err) { console.error("Admin Sidebar Invite Error"); }
    };
    fetchInviteCount();

    if (socket) {
      socket.on("notification", fetchInviteCount);
    }
    
    return () => {
      if (socket) socket.off("notification", fetchInviteCount);
    };
  }, [socket]);

  return (
    <div className="flex flex-col h-full relative">
      {/* Logo */}
      <div className="flex items-center border-b border-border shrink-0 overflow-hidden" style={{ height: 64, padding: "0 18px" }}>
        <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-lg shadow-primary/30">
          <span className="text-white font-black text-xs tracking-wide">BM</span>
        </div>
        <div className="ml-3 overflow-hidden flex items-center gap-2" style={labelStyle}>
          <span className="font-black text-foreground tracking-tight text-base whitespace-nowrap">BuildMate</span>
          {isAdmin && <span className="text-[8px] font-black bg-primary/20 text-primary px-1.5 py-0.5 rounded tracking-widest shrink-0">ADMIN</span>}
        </div>
        {mobileClose && (
          <button onClick={mobileClose} className="ml-auto text-foreground-muted hover:text-foreground p-1 rounded-lg hover:bg-foreground/5 transition-colors">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-4 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {links.map((link) => {
          const isActive = location.pathname === link.to;
          return (
            <button
              key={link.to}
              onClick={() => { navigate(link.to); onNavigate(); }}
              title={!isExpanded ? link.name : ""}
              className={`flex items-center w-full rounded-xl text-sm text-left relative focus:outline-none ${isActive ? "bg-primary/10 text-primary font-semibold" : "text-foreground-muted"
                }`}
              style={{ padding: "10px 12px", transition: `background-color 0.2s ${S}, color 0.2s ${S}` }}
              onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = "rgba(128,128,128,0.05)"; }}
              onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = ""; }}
            >
              {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary rounded-r-full" />}
              <span className={`shrink-0 flex ${isActive ? "text-primary" : "text-foreground-muted"}`} style={{ marginLeft: isActive ? 4 : 0, transition: `color 0.2s ${S}` }}>
                {link.icon}
              </span>
              <span className={`ml-3 ${isActive ? "text-primary" : ""}`} style={labelStyle}>{link.name}</span>

              {/* Invitational Badge Integration */}
              {link.name === "Notifications" && inviteCount > 0 && (
                <span className={`ml-auto flex items-center justify-center min-w-[20px] h-5 rounded-full bg-primary text-white text-[10px] font-black px-1.5 shadow-lg shadow-primary/30 animate-pulse`}
                  style={{ transform: !isExpanded ? 'translate(-8px, -12px)' : 'none', position: !isExpanded ? 'absolute' : 'relative' }}>
                  {inviteCount}
                </span>
              )}

              <span style={{ ...labelStyle, maxWidth: isActive && isExpanded ? 12 : 0, opacity: isActive ? 1 : 0, marginLeft: "auto", flexShrink: 0 }}>
                <span className="w-1.5 h-1.5 rounded-full bg-primary block shadow-sm shadow-primary/60" />
              </span>
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-border p-2.5 space-y-1.5">
        <div className="flex items-center rounded-xl overflow-hidden" style={{ padding: "8px 10px" }}>
          <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 overflow-hidden">
            {user?.profilePicture
              ? <img src={user.profilePicture} alt="" className="w-full h-full object-cover" />
              : <span className="text-primary font-black text-xs">{user?.name?.charAt(0)?.toUpperCase()}</span>
            }
          </div>
          <div className="ml-3 overflow-hidden" style={labelStyle}>
            <div className="flex items-center gap-1.5 leading-tight">
              <p className="font-semibold text-foreground text-xs truncate">{user?.name}</p>
              <div className="flex h-1.5 w-1.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
              </div>
            </div>
            <p className="text-[9px] font-bold text-foreground-muted uppercase tracking-widest">ADMIN • LIVE</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          title={!isExpanded ? "Logout" : ""}
          className="flex items-center w-full rounded-xl text-rose-400 focus:outline-none"
          style={{ padding: "9px 12px", transition: `background-color 0.2s ${S}` }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.08)"}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ""}
        >
          <span className="shrink-0 flex"><LogOut size={18} /></span>
          <span className="ml-3 text-sm font-semibold" style={labelStyle}>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default AdminSidebar;
