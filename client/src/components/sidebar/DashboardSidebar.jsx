import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { logoutUser } from "../../services/authService";

const DashboardSidebar = ({ user, setUser }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [desktopExpanded, setDesktopExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { name: "Dashboard", to: "/dashboard", icon: "🏠" },
    { name: "Projects", to: "/dashboard/projects", icon: "📁" },
    { name: "Materials", to: "/dashboard/materials", icon: "🧱" },
    { name: "Suppliers", to: "/dashboard/suppliers", icon: "🚚" },
    ...(user?.role === "supplier" || user?.role === "admin" ? [
      { name: "Requests", to: "/dashboard/requests", icon: "📝" }
    ] : []),
    {
      name: "Resources",
      to: user?.role === "admin" ? "/dashboard/admin-resources" : "/dashboard/global-resources",
      icon: "🛠️",
    },
  ];

  const handleLogout = () => {
    logoutUser();
    setUser?.(null);
    navigate("/login");
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md flex items-center px-6 z-50 border-b border-white/5 shadow-lg">
        <button
          onClick={() => setMobileOpen(true)}
          className="text-2xl text-foreground hover:text-primary transition-colors focus:outline-none"
          aria-label="Open Menu"
        >
          ☰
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
          fixed top-0 left-0 h-screen bg-background border-r border-white/5
          flex flex-col shadow-2xl overflow-hidden
          transition-all duration-300 ease-in-out
          ${desktopExpanded ? "md:w-64" : "md:w-20"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          z-50
        `}
      >
        {/* Header */}
        <div className="flex items-center gap-4 px-6 py-8 border-b border-white/5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
            <span className="text-white font-bold text-sm">BM</span>
          </div>
          {desktopExpanded && (
            <span className="font-extrabold text-xl text-foreground tracking-tight animate-fade-in whitespace-nowrap">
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
                  flex items-center gap-4 w-full px-4 py-3 rounded-xl
                  transition-all duration-200 text-sm text-left group
                  ${isActive
                    ? "bg-primary/10 text-primary font-bold"
                    : "text-gray-400 hover:bg-white/5 hover:text-foreground"
                  }
                  focus:outline-none
                `}
                title={!desktopExpanded ? link.name : ""}
              >
                <span className={`text-xl transition-transform group-hover:scale-110 ${isActive ? "text-primary" : "text-gray-500 group-hover:text-foreground"}`}>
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
        <div className="p-4 flex flex-col gap-4 border-t border-white/5 bg-white/2">
          {desktopExpanded && (
            <div className="px-2 animate-fade-in">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Signed in as</p>
              <p className="font-semibold text-foreground text-sm truncate">{user?.name}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className={`
              flex items-center gap-4 w-full py-3 rounded-xl
              transition-all duration-200 group
              ${desktopExpanded ? "bg-rose-500/10 text-rose-500 px-4" : "justify-center text-rose-500 hover:bg-rose-500/10"}
            `}
          >
            <span className="text-lg group-hover:scale-110 transition-transform">🔒</span>
            {desktopExpanded && <span className="font-bold text-sm">Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default DashboardSidebar;
