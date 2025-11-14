import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "../../styles/navbar.css";
const Navbar = () => {
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const handleScroll = () => {
      const sections = ["home", "features", "testimonials", "contact"];
      const scrollPosition = window.scrollY + window.innerHeight / 2;

      sections.forEach((id) => {
        const section = document.getElementById(id);
        if (section && scrollPosition >= section.offsetTop) {
          setActiveSection(id);
        }
      });
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNavigation = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav className="navbar">
      <a href="#home" className="logo no-underline smooth">BuildMate</a>

      <ul>
        {["home", "features", "testimonials", "contact"].map((item) => (
          <li key={item}>
            <a
              className={`nav-link smooth no-underline ${
                activeSection === item ? "active-nav" : ""
              }`}
              onClick={() => handleNavigation(item)}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </a>
          </li>
        ))}

        <li>
          <Link to="/login" className="btn-outline smooth no-underline">
            Login
          </Link>
        </li>

        <li>
          <Link to="/register" className="btn-fill smooth no-underline">
            Register
          </Link>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;
