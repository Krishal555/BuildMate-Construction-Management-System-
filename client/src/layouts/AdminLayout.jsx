import React, { useState, useContext } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import {
  BarChart3,
  Users,
  Building2,
  ShoppingCart,
  Package,
  TrendingUp,
  Settings,
  LogOut,
  FileText,
  Bell,
  Shield,
  Menu,
  X,
  ShieldCheck,
  Hammer,
  CheckSquare,
} from "lucide-react";
import Button from "../components/ui/Button.jsx";
import Modal from "../components/ui/Modal.jsx";

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SIDEBAR_W_OPEN = 240;
const SIDEBAR_W_CLOSED = 64;

const AdminLayout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const links = [
    { name: "Dashboard", to: "/admin/dashboard", icon: <BarChart3 size={19} /> },
    { name: "User Management", to: "/admin/users", icon: <Users size={19} /> },
    { name: "RBAC & Roles", to: "/admin/roles", icon: <Shield size={19} /> },
    { name: "Tenants", to: "/admin/tenants", icon: <Building2 size={19} /> },
    { name: "Suppliers & Contractors", to: "/admin/vendors", icon: <ShoppingCart size={19} /> },
    { name: "Inventory", to: "/admin/inventory", icon: <Package size={19} /> },
    { name: "Labour", to: "/admin/labour", icon: <Hammer size={19} /> },
    { name: "Verifications", to: "/admin/verifications", icon: <CheckSquare size={19} /> },
    { name: "Financial", to: "/admin/financial", icon: <TrendingUp size={19} /> },
    { name: "Audit Logs", to: "/admin/audit-logs", icon: <FileText size={19} /> },
    { name: "Notifications", to: "/admin/notifications", icon: <Bell size={19} /> },
    { name: "Settings", to: "/admin/settings", icon: <Settings size={19} /> },
  ];

  const handleLogout = () => { setShowLogoutModal(true); };
  const confirmLogout = () => { logout(); navigate("/login"); };

  const sidebarStyle = {
    width: open ? SIDEBAR_W_OPEN : SIDEBAR_W_CLOSED,
    transition: `width 500ms ${EASE}`,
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

  const SidebarContent = ({ isExpanded, lblStyle, onNavigate, mobileClose }) => (
    <div className="flex flex-col h-full relative">
      {/* Logo */}
      <div className="flex items-center border-b border-border shrink-0 overflow-hidden" style={{ height: 64, padding: "0 18px" }}>
        <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-lg shadow-primary/30">
          <span className="text-white font-black text-xs tracking-wide">BM</span>
        </div>
        <span className="ml-3 font-black text-foreground tracking-tight text-base" style={lblStyle}>
          Admin Panel
        </span>
        {mobileClose && (
          <button onClick={mobileClose} className="ml-auto text-foreground-muted hover:text-foreground p-1 rounded-lg hover:bg-foreground/5 transition-colors">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Admin badge */}
      <div className="overflow-hidden" style={{ ...lblStyle, maxWidth: isExpanded ? 240 : 0, padding: isExpanded ? "8px 18px 0" : "0" }}>
        <span className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-primary bg-primary/10 border border-primary/20 rounded-full px-2.5 py-1">
          <ShieldCheck size={9} /> Admin Control Center
        </span>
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
              className={`flex items-center w-full rounded-xl text-sm text-left relative group focus:outline-none ${isActive ? "bg-primary/10 text-primary font-semibold" : "text-foreground-muted"
                }`}
              style={{
                padding: "10px 12px",
                transition: `background-color 0.3s ${EASE}, color 0.3s ${EASE}`,
              }}
              onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = "rgba(128,128,128,0.05)"; }}
              onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = ""; }}
            >
              {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary rounded-r-full" />}
              <span
                className={`shrink-0 ${isActive ? "text-primary" : "text-foreground-muted"}`}
                style={{ transition: `transform 0.3s ${EASE}, color 0.3s ${EASE}`, display: "flex", marginLeft: isActive ? 4 : 0 }}
              >
                {link.icon}
              </span>
              <span className={`ml-3 ${isActive ? "text-primary" : ""}`} style={lblStyle}>
                {link.name}
              </span>
              <span style={{ ...lblStyle, maxWidth: isActive && isExpanded ? 12 : 0, opacity: isActive ? 1 : 0, marginLeft: "auto", flexShrink: 0 }}>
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
          <div className="ml-3 overflow-hidden" style={lblStyle}>
            <div className="flex items-center gap-1.5 leading-tight">
              <p className="font-semibold text-foreground text-xs truncate">{user?.name}</p>
              <div className="flex h-1.5 w-1.5 relative">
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
          className="flex items-center w-full rounded-xl text-rose-400 group focus:outline-none"
          style={{ padding: "9px 12px", transition: `background-color 0.3s ${EASE}` }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.08)"}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ""}
        >
          <span className="shrink-0 flex"><LogOut size={18} /></span>
          <span className="ml-3 text-sm font-semibold" style={lblStyle}>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-background/90 backdrop-blur-xl flex items-center px-5 z-50 border-b border-border shadow-lg">
        <Button variant="ghost" size="sm" onClick={() => setMobile(true)} className="!p-2">
          <Menu size={22} />
        </Button>
        <span className="ml-4 font-black text-foreground tracking-tight text-lg">BuildMate Admin</span>
      </header>

      {/* Mobile backdrop */}
      <div
        onClick={() => setMobile(false)}
        style={{
          position: "fixed", inset: 0, zIndex: 40,
          background: "rgba(0,0,0,0.5)",
          backdropFilter: "blur(6px)",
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
            transition: `transform 0.45s ${EASE}`,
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
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        style={sidebarStyle}
        className="hidden md:flex fixed top-0 left-0 h-screen bg-background/90 backdrop-blur-3xl border-r border-border flex-col shadow-[4px_0_24px_rgba(0,0,0,0.2)] z-50 overflow-hidden"
      >
        <SidebarContent isExpanded={open} lblStyle={labelStyle} onNavigate={() => { }} />
      </aside>

      {/* Main content area — offset by sidebar width */}
      <div
        className="flex flex-col min-h-screen"
        style={{
          marginLeft: open ? SIDEBAR_W_OPEN : SIDEBAR_W_CLOSED,
          transition: `margin-left 500ms ${EASE}`,
        }}
      >
        <div className="flex-1 overflow-auto pt-14 md:pt-0">
          <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
            {children}
          </div>
        </div>
      </div>

      <Modal
        title="Confirm Logout"
        open={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        footer={(
          <>
            <Button variant="secondary" onClick={() => setShowLogoutModal(false)}>Cancel</Button>
            <Button variant="danger" onClick={confirmLogout}>Logout</Button>
          </>
        )}
      >
        <p className="text-sm text-foreground-muted leading-relaxed">
          Are you sure you want to end your active session and sign out of the Admin Control Center?
        </p>
      </Modal>
    </>
  );
};

export default AdminLayout;
