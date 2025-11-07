import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const Navbar = () => {
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const handleScroll = () => {
      const sections = ["home", "features", "testimonials", "contact"];
      const scrollPosition = window.scrollY + window.innerHeight / 2;

      sections.forEach((id) => {
        const section = document.getElementById(id);
        if (section) {
          if (scrollPosition >= section.offsetTop) {
            setActiveSection(id);
          }
        }
      });
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav className="navbar">
      <a href="#home" className="logo">BuildMate</a>
      <ul>
        <li>
          <a href="#home" className={activeSection === "home" ? "text-accent" : ""}>
            Home
          </a>
        </li>
        <li>
          <a href="#features" className={activeSection === "features" ? "text-accent" : ""}>
            Features
          </a>
        </li>
        <li>
          <a href="#testimonials" className={activeSection === "testimonials" ? "text-accent" : ""}>
            Testimonials
          </a>
        </li>
        <li>
          <a href="#contact" className={activeSection === "contact" ? "text-accent" : ""}>
            Contact
          </a>
        </li>
        <li>
          <Link to="/login" className="btn-outline">Login</Link>
        </li>
        <li>
          <Link to="/register" className="btn-fill">Register</Link>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;
