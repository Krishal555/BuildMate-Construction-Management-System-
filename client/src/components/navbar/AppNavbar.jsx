import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { logoutUser } from "../../services/authService";

const AppNavbar = ({ user, setUser }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);

  // Landing page scroll tracking
  useEffect(() => {
    if (location.pathname.startsWith("/dashboard")) return;

    const handleScroll = () => {
      const sections = ["home", "features", "testimonials", "contact"];
      const midpoint = window.scrollY + window.innerHeight / 2;
      sections.forEach((id) => {
        const sec = document.getElementById(id);
        if (sec && midpoint >= sec.offsetTop) setActiveSection(id);
      });
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname]);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  };

  const handleDashboardNav = (to) => {
    navigate(to);
    window.scrollTo({ top: 0, behavior: "smooth" }); // smooth scroll
    setMenuOpen(false);
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    navigate("/login");
  };

  const navbarClasses =
    "w-full fixed top-0 left-0 z-50 flex items-center justify-between px-6 py-3 backdrop-blur-md bg-[rgba(17,24,39,0.65)] border-b border-white/10 shadow-md transition-colors duration-300";

  const linkClasses =
    "text-white font-medium px-2 py-1 rounded-md transition";

  const btnAccent = "btn-accent";
  const btnBack = "btn-back";

  const dashboardLinks = [
    { name: "Projects", to: "/dashboard/projects" },
    { name: "Materials", to: "/dashboard/materials" },
    { name: "Suppliers", to: "/dashboard/suppliers" },
    { name: "Purchase Requests", to: "/dashboard/requests" },
  ];

  // -------------------- DASHBOARD NAVBAR --------------------
  if (location.pathname.startsWith("/dashboard") && user) {
    return (
      <nav className={navbarClasses}>
        <div className="flex items-center gap-6">
          <button
            onClick={() => {
              navigate("/dashboard");
              window.scrollTo({ top: 0, behavior: "smooth" });
              setMenuOpen(false);
            }}
            className="text-2xl font-bold tracking-wide text-white hover:text-var(--accent) transition"
          >
            BuildMate
          </button>

          {/* Desktop links */}
          <ul className="hidden md:flex gap-6">
            {dashboardLinks.map((item) => (
              <li key={item.name}>
                <button
                  onClick={() => handleDashboardNav(item.to)}
                  className={`${linkClasses} ${
                    location.pathname === item.to
                      ? "bg-[rgba(255,255,255,0.1)] text-var(--accent)"
                      : "hover:bg-[rgba(255,255,255,0.1)] hover:text-var(--accent)"
                  }`}
                >
                  {item.name}
                </button>
              </li>
            ))}
          </ul>

          {/* Mobile Hamburger */}
          <button
            className="md:hidden p-2 rounded-md hover:bg-white/10 transition"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d={
                  menuOpen
                    ? "M6 18L18 6M6 6l12 12"
                    : "M4 6h16M4 12h16M4 18h16"
                }
              />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden md:block font-medium text-white">
            Hello, {user?.name}
          </span>
          <button onClick={handleLogout} className={btnAccent}>
            Logout
          </button>
        </div>

        {menuOpen && (
          <div className="absolute top-full left-0 w-full flex flex-col gap-2 py-4 px-6 md:hidden bg-[rgba(17,24,39,0.65)] backdrop-blur-md border-t border-white/10 z-40">
            {dashboardLinks.map((item) => (
              <button
                key={item.name}
                onClick={() => handleDashboardNav(item.to)}
                className={`${linkClasses} ${
                  location.pathname === item.to
                    ? "bg-[rgba(255,255,255,0.1)] text-var(--accent)"
                    : "hover:bg-[rgba(255,255,255,0.1)] hover:text-var(--accent)"
                }`}
              >
                {item.name}
              </button>
            ))}
            <span className="font-medium text-white mt-2">
              Hello, {user?.name}
            </span>
            <button onClick={handleLogout} className={btnAccent + " mt-2"}>
              Logout
            </button>
          </div>
        )}
      </nav>
    );
  }

  // -------------------- LANDING NAVBAR --------------------
  return (
    <nav className={navbarClasses}>
      <button
        onClick={() => {
          scrollTo("home");
          setMenuOpen(false);
        }}
        className="text-2xl font-extrabold text-white hover:text-var(--accent) transition"
      >
        BuildMate
      </button>

      <ul className="hidden md:flex items-center gap-6">
        {["Home", "Features", "Testimonials", "Contact"].map((item) => (
          <li key={item}>
            <button
              onClick={() => scrollTo(item)}
              className={`${linkClasses} ${
                activeSection === item
                  ? "bg-[rgba(255,255,255,0.1)] text-var(--accent)"
                  : "hover:bg-[rgba(255,255,255,0.1)] hover:text-var(--accent)"
              }`}
            >
              {item}
            </button>
          </li>
        ))}
        <li>
          <Link to="/login" className={btnBack}>
            Login
          </Link>
        </li>
        <li>
          <Link to="/register" className={btnAccent}>
            Register
          </Link>
        </li>
      </ul>

      <button
        className="md:hidden p-2 rounded-md hover:bg-white/10 transition"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <svg
          className="w-6 h-6 text-white"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d={
              menuOpen
                ? "M6 18L18 6M6 6l12 12"
                : "M4 6h16M4 12h16M4 18h16"
            }
          />
        </svg>
      </button>

      {menuOpen && (
        <div className="absolute top-full left-0 w-full flex flex-col gap-2 py-4 px-6 md:hidden bg-[rgba(17,24,39,0.65)] backdrop-blur-md border-t border-white/10 z-40">
          {["home", "features", "testimonials", "contact"].map((item) => (
            <button
              key={item}
              onClick={() => scrollTo(item)}
              className={`${linkClasses} text-left ${
                activeSection === item
                  ? "bg-[rgba(255,255,255,0.1)] text-var(--accent)"
                  : "hover:bg-[rgba(255,255,255,0.1)] hover:text-var(--accent)"
              }`}
            >
              {item}
            </button>
          ))}
          <Link to="/login" className={btnBack + " mt-2"}>
            Login
          </Link>
          <Link to="/register" className={btnAccent + " mt-2"}>
            Register
          </Link>
        </div>
      )}
    </nav>
  );
};

export default AppNavbar;
