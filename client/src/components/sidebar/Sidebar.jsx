import React from "react";
import {
  FaTachometerAlt,
  FaProjectDiagram,
  FaBoxOpen,
  FaUsers,
  FaCog,
} from "react-icons/fa";

const Sidebar = () => {
  const menuItems = [
    { name: "Dashboard", icon: <FaTachometerAlt /> },
    { name: "Projects", icon: <FaProjectDiagram /> },
    { name: "Materials", icon: <FaBoxOpen /> },
    { name: "Contractors", icon: <FaUsers /> },
    { name: "Settings", icon: <FaCog /> },
  ];

  return (
    <aside className="sidebar bg-gray-900 text-white w-64 min-h-screen fixed flex flex-col z-40 shadow-lg">
      {/* Logo */}
      <div className="logo text-center py-6 border-b border-gray-700">
        <h2 className="text-2xl font-bold tracking-wide">BuildMate</h2>
      </div>

      {/* Menu Items */}
      <nav className="menu flex flex-col mt-6">
        {menuItems.map((item) => (
          <a
            key={item.name}
            href="#"
            className="menu-item flex items-center gap-3 px-6 py-3 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <span className="text-lg">{item.icon}</span>
            <span className="font-medium">{item.name}</span>
          </a>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
