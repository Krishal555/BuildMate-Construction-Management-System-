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
    { name: "Requests", to: "/dashboard/requests", icon: "📄" },
  ];

  const handleLogout = () => {
    logoutUser();
    setUser?.(null);
    navigate("/login");
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[var(--card)] border-b border-[var(--border)] flex items-center px-4 z-50">
        <button
          onClick={() => setMobileOpen(true)}
          className="text-2xl hover:text-[var(--accent)] transition-colors focus:outline-none"
          aria-label="Open Menu"
        >
          ☰
        </button>
        <span className="ml-4 font-bold text-[var(--accent)] text-lg">BuildMate</span>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 transition-opacity md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        onMouseEnter={() => setDesktopExpanded(true)}
        onMouseLeave={() => setDesktopExpanded(false)}
        className={`
          fixed top-0 left-0 h-screen bg-[var(--card)] border-r border-[var(--border)] z-50
          flex flex-col shadow-lg overflow-hidden
          transition-all duration-300 ease-in-out
          ${desktopExpanded ? "md:w-64" : "md:w-20"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-center p-5 border-b border-[var(--border)]">
          {desktopExpanded ? (
            <span className="font-bold text-lg text-[var(--accent)] tracking-wide animate-fadeIn">
              BuildMate
            </span>
          ) : (
            <span className="text-[var(--accent)] text-lg font-bold animate-fadeIn">BM</span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-2 overflow-y-auto">
          {links.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <button
                key={link.to}
                onClick={() => {
                  navigate(link.to);
                  setMobileOpen(false);
                }}
                className={`
                  flex items-center gap-4 w-full px-3 py-3 rounded-lg transition-all duration-300 text-sm
                  ${isActive
                    ? "bg-[var(--accent)] text-white font-medium shadow-md scale-105"
                    : "text-gray-300 hover:bg-[var(--accent)]/10 hover:text-[var(--accent)] hover:scale-105"}
                  focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-1`}
              >
                <span className="text-lg">{link.icon}</span>
                {desktopExpanded && (
                  <span className="truncate animate-fadeIn">{link.name}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--border)] flex flex-col gap-3">
          {desktopExpanded && (
            <p className="text-sm text-gray-400 leading-snug animate-fadeIn">
              Signed in as <br />
              <span className="font-semibold text-white">{user?.name}</span>
            </p>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full py-2 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-500 shadow-md transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-1 animate-fadeIn"
          >
            🔒 
            {desktopExpanded && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default DashboardSidebar;
