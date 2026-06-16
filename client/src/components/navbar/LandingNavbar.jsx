import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";

const SECTIONS = [
  { id: "home", label: "Home" },
  { id: "features", label: "Features" },
  { id: "marketplace", label: "Marketplace" },
  { id: "contact", label: "Contact" }
];

const LandingNavbar = () => {
  const location = useLocation();
  const [activeSection, setActiveSection] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
      if (location.pathname !== "/") return;

      const midpoint = window.scrollY + 100;
      let current = "home";

      SECTIONS.forEach((s) => {
        const section = document.getElementById(s.id);
        if (section && midpoint >= section.offsetTop) {
          current = s.id;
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
      const navbarHeight = 80;
      window.scrollTo({
        top: section.offsetTop - navbarHeight,
        behavior: "smooth",
      });
      setMenuOpen(false);
    }
  };

  return (
    <header className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-slate-950/80 backdrop-blur-2xl border-b border-white/[0.06] py-4 shadow-[0_8px_30px_rgb(0,0,0,0.5)]' : 'bg-transparent py-6'}`}>
      <div className="container mx-auto px-6 flex items-center justify-between">
        {/* Brand */}
        <button
          onClick={() => (location.pathname === "/" ? scrollToSection("home") : window.location.href = "/")}
          className="flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20 group-hover:rotate-[10deg] transition-all duration-500">
            <span className="text-white font-black text-sm tracking-tighter">BM</span>
          </div>
          <div className="text-left">
            <h1 className="text-xl font-black text-white tracking-tighter leading-none group-hover:text-primary transition-colors duration-300">BuildMate</h1>
            <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mt-0.5">Construction</p>
          </div>
        </button>

        {/* Desktop Menu */}
        <nav className="hidden lg:flex items-center gap-1">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => (location.pathname === "/" ? scrollToSection(s.id) : window.location.href = `/#${s.id}`)}
              className={`px-5 py-2 rounded-xl font-bold text-[10px] uppercase tracking-[0.2em] transition-all relative group ${activeSection === s.id
                ? "text-primary"
                : "text-slate-400 hover:text-white"
                }`}
            >
              {s.label}
              {activeSection === s.id && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-1 bg-primary rounded-full animate-in slide-in-from-bottom-1 duration-500" />
              )}
            </button>
          ))}

          <div className="h-4 w-px bg-white/[0.08] mx-6"></div>

          <Link
            className="px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white transition-all mr-2"
            to="/login"
          >
            Sign In
          </Link>
          <Link
            className="px-8 py-3 rounded-xl bg-primary text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all duration-350"
            to="/register"
          >
            Get Started
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button
          className="lg:hidden w-11 h-11 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-center text-slate-400 hover:text-primary transition-all overflow-hidden"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <div className="relative w-6 h-6">
            <Bars3Icon className={`absolute inset-0 w-6 h-6 transition-all duration-500 ${menuOpen ? 'opacity-0 rotate-90 scale-50' : 'opacity-100 rotate-0 scale-100'}`} />
            <XMarkIcon className={`absolute inset-0 w-6 h-6 transition-all duration-500 ${menuOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-50'}`} />
          </div>
        </button>
      </div>

      {/* Mobile Menu */}
      <div className={`lg:hidden fixed inset-x-0 top-[72px] bg-slate-950/98 backdrop-blur-3xl border-b border-white/[0.06] shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] origin-top ${menuOpen ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-0 pointer-events-none'}`}>
        <nav className="p-8 flex flex-col gap-4">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => (location.pathname === "/" ? scrollToSection(s.id) : window.location.href = `/#${s.id}`)}
              className={`w-full text-left p-4 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] transition-all ${activeSection === s.id
                ? "bg-primary/10 text-primary border border-primary/20"
                : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                }`}
            >
              {s.label}
            </button>
          ))}
          <div className="h-px bg-white/[0.06] my-2"></div>
          <div className="grid grid-cols-2 gap-4">
            <Link
              className="px-4 py-5 rounded-[1.5rem] bg-white/[0.03] border border-white/[0.08] text-center text-[10px] font-black uppercase tracking-[0.2em] text-slate-300"
              to="/login"
              onClick={() => setMenuOpen(false)}
            >
              Sign In
            </Link>
            <Link
              className="px-4 py-5 rounded-[1.5rem] bg-primary text-white text-center text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20"
              to="/register"
              onClick={() => setMenuOpen(false)}
            >
              Join Now
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
};

export default LandingNavbar;
