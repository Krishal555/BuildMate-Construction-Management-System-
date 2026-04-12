import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";

const SECTIONS = ["home", "features", "testimonials", "contact"];

const LandingNavbar = () => {
  const location = useLocation();
  const [activeSection, setActiveSection] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);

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
      const navbarHeight = 72;
      window.scrollTo({
        top: section.offsetTop - navbarHeight,
        behavior: "smooth",
      });
      setMenuOpen(false);
    }
  };

  return (
    <header className="w-full fixed top-0 left-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
        {/* Brand */}
        <button
          onClick={() => (location.pathname === "/" ? scrollToSection("home") : window.location.href = "/")}
          className="text-2xl font-bold text-foreground flex items-center gap-2 group transition-all"
        >
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">
            <span className="text-white font-bold text-xs">BM</span>
          </div>
          <span className="tracking-tight">BuildMate</span>
        </button>

        {/* Desktop Menu */}
        <nav className="hidden md:flex items-center gap-2">
          {SECTIONS.map((section) => (
            <button
              key={section}
              onClick={() => (location.pathname === "/" ? scrollToSection(section) : window.location.href = `/#${section}`)}
              className={`px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-widest transition-all ${activeSection === section
                ? "bg-foreground/5 text-primary"
                : "text-foreground-muted hover:text-foreground hover:bg-foreground/5"
                }`}
            >
              {section}
            </button>
          ))}

          <div className="h-6 w-px bg-foreground/10 mx-4"></div>

          <Link
            className="px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest text-foreground-muted hover:text-foreground transition-all"
            to="/login"
          >
            Login
          </Link>
          <Link
            className="btn btn-primary px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest shadow-lg shadow-primary/20"
            to="/register"
          >
            Join Now
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button
          className="md:hidden p-2 text-foreground-muted hover:text-foreground transition-all"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <XMarkIcon className="w-6 h-6" /> : <Bars3Icon className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <nav className="md:hidden w-full bg-background/95 backdrop-blur-2xl border-t border-border shadow-2xl animate-fade-in">
          <div className="flex flex-col p-6 gap-2">
            {SECTIONS.map((section) => (
              <button
                key={section}
                onClick={() => (location.pathname === "/" ? scrollToSection(section) : window.location.href = `/#${section}`)}
                className={`w-full text-left px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-all ${activeSection === section
                  ? "bg-primary/10 text-primary"
                  : "text-foreground-muted hover:bg-foreground/5"
                  }`}
              >
                {section}
              </button>
            ))}
            <div className="h-px bg-foreground/5 my-2"></div>
            <Link
              className="w-full text-center px-4 py-4 rounded-xl text-xs font-bold uppercase tracking-widest text-foreground-muted hover:bg-foreground/5"
              to="/login"
              onClick={() => setMenuOpen(false)}
            >
              Login
            </Link>
            <Link
              className="w-full text-center px-4 py-4 bg-primary text-white rounded-xl text-xs font-bold uppercase tracking-widest shadow-lg shadow-primary/20"
              to="/register"
              onClick={() => setMenuOpen(false)}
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
