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
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#1e2937]/90 backdrop-blur-md flex items-center px-5 z-50 shadow-md">
        <button
          onClick={() => setMobileOpen(true)}
          className="text-2xl hover:text-yellow-400 transition-colors focus:outline-none"
          aria-label="Open Menu"
        >
          ☰
        </button>
        <span className="ml-5 font-bold text-yellow-400 text-lg">BuildMate</span>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        onMouseEnter={() => setDesktopExpanded(true)}
        onMouseLeave={() => setDesktopExpanded(false)}
        className={`
          fixed top-0 left-0 h-screen bg-[#111827]/90 backdrop-blur-lg
          flex flex-col shadow-xl overflow-hidden
          transition-all duration-300 ease-in-out
          ${desktopExpanded ? "md:w-64" : "md:w-20"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          rounded-r-2xl z-50
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-center p-6 border-b border-gray-800">
          {desktopExpanded ? (
            <span className="font-bold text-lg text-yellow-400 tracking-wide">BuildMate</span>
          ) : (
            <span className="text-yellow-400 text-lg font-bold">BM</span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-2 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-gray-900">
          {links.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <button
                key={link.to}
                onClick={() => { navigate(link.to); setMobileOpen(false); }}
                className={`
                  flex items-center gap-3 w-full px-4 py-3 rounded-xl
                  transition-all duration-300 text-sm text-left
                  ${isActive
                    ? "bg-yellow-400/20 text-yellow-400 font-semibold shadow-inner scale-105"
                    : "text-gray-300 hover:bg-yellow-400/10 hover:text-yellow-400 hover:scale-105"
                  }
                  focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-offset-1
                `}
                title={!desktopExpanded ? link.name : ""}
              >
                <span className="text-lg">{link.icon}</span>
                {desktopExpanded && <span className="truncate">{link.name}</span>}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-5 flex flex-col gap-4 border-t border-gray-800">
          {desktopExpanded && (
            <p className="text-sm text-gray-400 leading-snug">
              Signed in as <br />
              <span className="font-semibold text-white">{user?.name}</span>
            </p>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full py-2 text-sm font-semibold rounded-xl bg-red-600 hover:bg-red-500 text-white shadow-lg transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-1"
          >
            🔒 {desktopExpanded && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default DashboardSidebar;
