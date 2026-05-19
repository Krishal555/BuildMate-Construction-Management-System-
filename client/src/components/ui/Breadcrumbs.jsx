import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

const Breadcrumbs = ({ customName, className = "mb-6" }) => {
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter((x) => x);

  // Helper to format segments and handle MongoDB IDs gracefully
  const formatSegment = (segment) => {
    if (/^[0-9a-fA-F]{24}$/.test(segment)) {
      return customName || "Details";
    }
    return segment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <nav className={`flex items-center gap-2.5 text-[10px] font-black uppercase tracking-widest text-foreground-muted overflow-x-auto whitespace-nowrap py-1 scrollbar-none no-scrollbar ${className}`}>
      <Link
        to="/dashboard"
        className="hover:text-primary transition-colors flex items-center gap-1.5 shrink-0 group"
      >
        <div className="w-6 h-6 rounded-lg bg-foreground/5 flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-all">
          <Home size={11} />
        </div>
        <span>Home</span>
      </Link>

      {pathnames.map((name, index) => {
        const routeTo = `/${pathnames.slice(0, index + 1).join("/")}`;
        const isLast = index === pathnames.length - 1;

        if (name.toLowerCase() === "dashboard") return null;

        return (
          <React.Fragment key={name}>
            <ChevronRight size={10} className="text-foreground/10 shrink-0" />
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
