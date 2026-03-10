import React, { useState, useContext } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import {
  Home,
  FolderOpen,
  ClipboardList,
  Box,
  Truck,
  FileText,
  Receipt,
  Wrench,
  Settings,
  LogOut,
  Menu,
  ShieldCheck
} from "lucide-react";

const DashboardSidebar = ({ user }) => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [desktopExpanded, setDesktopExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { name: "Dashboard", to: "/dashboard", icon: <Home size={20} /> },
    { name: "Projects", to: "/dashboard/projects", icon: <FolderOpen size={20} /> },
    { name: "Daily Track", to: "/dashboard/daily-tracking", icon: <ClipboardList size={20} /> },
    { name: "Materials", to: "/dashboard/materials", icon: <Box size={20} /> },
    { name: "Suppliers", to: "/dashboard/suppliers", icon: <Truck size={20} /> },
    ...(user?.role === "supplier" || user?.role === "admin" ? [
      { name: "Requests", to: "/dashboard/requests", icon: <FileText size={20} /> }
    ] : []),
    { name: "Receipts", to: "/dashboard/receipts", icon: <Receipt size={20} /> },
    {
      name: user?.role === "admin" ? "Admin Center" : "Resources",
      to: user?.role === "admin" ? "/dashboard/admin-resources" : "/dashboard/global-resources",
      icon: user?.role === "admin" ? <ShieldCheck size={20} /> : <Wrench size={20} />,
    },
    { name: "Settings", to: "/dashboard/settings", icon: <Settings size={20} /> },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md flex items-center px-6 z-50 border-b border-border shadow-lg">
        <button
          onClick={() => setMobileOpen(true)}
          className="text-2xl text-foreground hover:text-primary transition-colors focus:outline-none flex items-center justify-center p-2"
          aria-label="Open Menu"
        >
          <Menu size={24} />
        </button>
        <span className="ml-4 font-extrabold text-foreground tracking-tight text-xl">BuildMate</span>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        onMouseEnter={() => setDesktopExpanded(true)}
        onMouseLeave={() => setDesktopExpanded(false)}
        className={`
          fixed top-0 left-0 h-screen bg-background/80 backdrop-blur-3xl border-r border-white/5
          flex flex-col shadow-[20px_0_50px_rgba(0,0,0,0.3)] overflow-hidden
          transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1)
          ${desktopExpanded ? "md:w-64" : "md:w-20"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          z-50
        `}
      >
        {/* Header */}
        <div className="flex items-center gap-4 px-6 py-8 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
            <span className="text-white font-bold text-sm">BM</span>
          </div>
          {desktopExpanded && (
            <span className="font-extrabold text-xl text-foreground tracking-tight animate-fade-in whitespace-nowrap text-white">
              BuildMate
            </span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
          {links.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <button
                key={link.to}
                onClick={() => { navigate(link.to); setMobileOpen(false); }}
                className={`
                  flex items-center gap-4 w-full px-4 py-3.5 rounded-2xl
                  transition-all duration-300 text-sm text-left group relative
                  ${isActive
                    ? "bg-primary/10 text-primary font-bold shadow-[inset_0_0_20px_rgba(14,165,233,0.05)]"
                    : "text-foreground-muted hover:bg-white/5 hover:text-foreground hover:translate-x-1"
                  }
                  focus:outline-none
                `}
                title={!desktopExpanded ? link.name : ""}
              >
                <span className={`transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_8px_rgba(14,165,233,0.3)] ${isActive ? "text-primary scale-110" : "text-foreground-muted group-hover:text-foreground"}`}>
                  {link.icon}
                </span>
                {desktopExpanded && (
                  <span className="truncate animate-fade-in">{link.name}</span>
                )}
                {isActive && desktopExpanded && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-sm shadow-primary/50" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 flex flex-col gap-4 border-t border-border bg-overlay/50">
          <div className={`flex items-center gap-3 ${!desktopExpanded && 'justify-center'}`}>
            <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 overflow-hidden flex items-center justify-center shrink-0">
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-primary font-bold text-sm">{user?.name?.charAt(0)}</span>
              )}
            </div>
            {desktopExpanded && (
              <div className="px-2 animate-fade-in truncate">
                <p className="font-semibold text-foreground text-sm truncate">{user?.name}</p>
                <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest truncate">{user?.role}</p>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            className={`
              flex items-center gap-4 w-full py-3 rounded-xl
              transition-all duration-200 group
              ${desktopExpanded ? "bg-rose-500/10 text-rose-500 px-4" : "justify-center text-rose-500 hover:bg-rose-500/10"}
            `}
          >
            <span className="group-hover:scale-110 transition-transform flex items-center justify-center">
              <LogOut size={20} />
            </span>
            {desktopExpanded && <span className="font-bold text-sm">Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default DashboardSidebar;
