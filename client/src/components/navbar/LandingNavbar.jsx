import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

const SECTIONS = ["home", "features", "testimonials", "contact"];

const LandingNavbar = () => {
  const location = useLocation();
  const [activeSection, setActiveSection] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);

  // Scroll spy for landing page
  useEffect(() => {
    if (location.pathname !== "/") return;

    const handleScroll = () => {
      const midpoint = window.scrollY + window.innerHeight / 2;
      let current = "home";

      SECTIONS.forEach((id) => {
        const section = document.getElementById(id);
        if (section && midpoint >= section.offsetTop) {
          current = id;
        }
      });

      setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname]);

  const scrollToSection = (id) => {
    const section = document.getElementById(id);
    if (section) {
      const navbarHeight = 64; // adjust for fixed navbar height
      window.scrollTo({
        top: section.offsetTop - navbarHeight,
        behavior: "smooth",
      });
      setMenuOpen(false);
    }
  };

  return (
    <header className="w-full fixed top-0 left-0 z-50 bg-[rgba(17,24,39,0.85)] backdrop-blur-md border-b border-white/10 shadow-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4 md:py-3">
        {/* Brand / Logo */}
        <button
          onClick={() => scrollToSection("home")}
          className="text-2xl md:text-3xl font-extrabold text-white hover:text-[var(--accent)] transition"
          aria-label="Go to Home"
        >
          BuildMate
        </button>

        {/* Desktop Menu */}
        <nav className="hidden md:flex items-center gap-6">
          {SECTIONS.map((section) => (
            <button
              key={section}
              onClick={() => scrollToSection(section)}
              className={`px-4 py-2 rounded-md font-medium text-white transition duration-300 ${
                activeSection === section
                  ? "bg-white/10 text-[var(--accent)]"
                  : "hover:bg-white/10 hover:text-[var(--accent)]"
              }`}
              aria-current={activeSection === section ? "page" : undefined}
            >
              {section.charAt(0).toUpperCase() + section.slice(1)}
            </button>
          ))}

          <Link
            className="px-4 py-2 border border-white/20 rounded-md hover:bg-white/10 transition"
            to="/login"
          >
            Login
          </Link>
          <Link
            className="px-4 py-2 bg-[var(--accent)] text-white rounded-md hover:brightness-90 transition"
            to="/register"
          >
            Register
          </Link>
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          className="md:hidden p-2 rounded-md hover:bg-white/10 transition"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <nav className="md:hidden w-full bg-[rgba(17,24,39,0.95)] backdrop-blur-md border-t border-white/10 shadow-md">
          <div className="flex flex-col px-6 py-4 gap-3">
            {SECTIONS.map((section) => (
              <button
                key={section}
                onClick={() => scrollToSection(section)}
                className={`w-full text-left px-4 py-2 rounded-md font-medium text-white transition duration-300 ${
                  activeSection === section
                    ? "bg-white/10 text-[var(--accent)]"
                    : "hover:bg-white/10 hover:text-[var(--accent)]"
                }`}
              >
                {section.charAt(0).toUpperCase() + section.slice(1)}
              </button>
            ))}

            <Link
              className="w-full text-center px-4 py-2 border border-white/20 rounded-md hover:bg-white/10 transition"
              to="/login"
            >
              Login
            </Link>
            <Link
              className="w-full text-center px-4 py-2 bg-[var(--accent)] text-white rounded-md hover:brightness-90 transition"
              to="/register"
            >
              Register
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
};

export default LandingNavbar;
