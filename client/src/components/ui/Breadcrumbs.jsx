import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FaChevronRight, FaHome } from "react-icons/fa";

const Breadcrumbs = ({ customName }) => {
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter((x) => x);

  // Helper to capitalize and format path segments
  const formatSegment = (segment) => {
    // Check if it's a MongoDB ID (usually 24 hex chars)
    if (/^[0-9a-fA-F]{24}$/.test(segment)) {
      return customName || "Details";
    }
    return segment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <nav className="flex items-center gap-3 text-sm font-bold uppercase tracking-widest text-foreground-muted mb-8 overflow-x-auto whitespace-nowrap py-2 custom-scrollbar no-scrollbar">
      <Link
        to="/dashboard"
        className="hover:text-primary transition-colors flex items-center gap-2 shrink-0 group"
      >
        <div className="w-8 h-8 rounded-lg bg-foreground/5 flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-all">
          <FaHome size={14} />
        </div>
        <span>Dashboard</span>
      </Link>

      {pathnames.map((name, index) => {
        const routeTo = `/${pathnames.slice(0, index + 1).join("/")}`;
        const isLast = index === pathnames.length - 1;

        // Skip "dashboard" since we already have a home link
        if (name.toLowerCase() === "dashboard") return null;

        return (
          <React.Fragment key={name}>
            <FaChevronRight size={10} className="text-foreground/10 shrink-0" />
            {isLast ? (
              <span className="text-primary truncate max-w-[200px]">
                {formatSegment(name)}
              </span>
            ) : (
              <Link
                to={routeTo}
                className="hover:text-primary transition-colors truncate max-w-[150px]"
              >
                {formatSegment(name)}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export default Breadcrumbs;
