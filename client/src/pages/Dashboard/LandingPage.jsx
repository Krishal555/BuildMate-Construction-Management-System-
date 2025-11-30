import React, { useState, useEffect } from "react";
import { FaTwitter, FaLinkedin, FaFacebook, FaInstagram } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import Card from "../../components/card/Card.jsx";
import AppNavbar from "../../components/navbar/AppNavbar.jsx"; // Use only this
import Loading from "../../components/ui/loading/loading.jsx";

// Simulated fetch for stats
const fetchStats = async () => {
  return new Promise((resolve) =>
    setTimeout(
      () =>
        resolve([
          { title: "Total Projects", value: "12" },
          { title: "Ongoing Projects", value: "5" },
          { title: "Materials in Stock", value: "234" },
          { title: "Contractors", value: "8" },
        ]),
      1000
    )
  );
};

// Simulated fetch for testimonials
const fetchTestimonials = async () => {
  return new Promise((resolve) =>
    setTimeout(
      () =>
        resolve([
          { quote: "BuildMate has streamlined our construction workflow.", name: "John Doe, Project Manager" },
          { quote: "Tracking materials and contractors has never been easier.", name: "Jane Smith, Contractor" },
          { quote: "A must-have tool for construction teams of any size!", name: "Michael Brown, Site Supervisor" },
        ]),
      1000
    )
  );
};

function LandingPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);
  const [errorStats, setErrorStats] = useState(null);
  const [errorTestimonials, setErrorTestimonials] = useState(null);

  // Fetch stats and testimonials
  useEffect(() => {
    const loadData = async () => {
      try {
        const statsData = await fetchStats();
        setStats(statsData);
        setLoadingStats(false);
      } catch (error) {
        setErrorStats(error.message);
        setLoadingStats(false);
      }

      try {
        const testimonialsData = await fetchTestimonials();
        setTestimonials(testimonialsData);
        setLoadingTestimonials(false);
      } catch (error) {
        setErrorTestimonials(error.message);
        setLoadingTestimonials(false);
      }
    };
    loadData();
  }, []);

  const handleGetStarted = () => {
    navigate("/register");
  };

  return (
    <>
      <AppNavbar /> {/* Only use AppNavbar now */}

      {/* Hero Section */}
      <section
        id="home"
        className="hero text-center py-32 px-6 bg-gradient-to-r from-blue-800 via-purple-700 to-orange-500 text-white"
      >
        <h1 className="text-5xl font-extrabold mb-4">BuildMate</h1>
        <p className="text-xl mb-8 opacity-90">
          All-in-one Construction Management System to streamline projects, manage materials, and track contractors.
        </p>
        <div className="flex justify-center gap-4 flex-wrap">
          <button className="btn-primary" onClick={handleGetStarted}>
            Get Started
          </button>
        </div>
      </section>

      {/* Stats Section */}
      <section className="cards grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 px-6 py-12">
        {loadingStats ? (
          <Loading />
        ) : errorStats ? (
          <div className="text-red-500">{errorStats}</div>
        ) : (
          stats.map((stat) => <Card key={stat.title} title={stat.title} value={stat.value} />)
        )}
      </section>

      {/* Features Section */}
      <section id="features" className="features px-6 py-12 bg-gray-900 rounded-xl mx-6 my-8">
        <h2 className="text-3xl font-bold text-center mb-8">Key Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: "Project Management", desc: "Manage all your projects efficiently with timelines, tasks, and updates." },
            { title: "Material Inventory", desc: "Keep track of materials in real-time and optimize usage." },
            { title: "Contractor Updates", desc: "Receive timely updates from contractors and workers." },
            { title: "Reporting & Analytics", desc: "Generate detailed reports to track progress and performance." },
            { title: "Task Automation", desc: "Automate repetitive tasks and reminders to save time." },
            { title: "Mobile Access", desc: "Monitor projects and inventory on the go with our mobile app." },
          ].map((feature) => (
            <div key={feature.title} className="card p-6 text-center hover:shadow-xl transition">
              <h3 className="font-semibold text-xl mb-2">{feature.title}</h3>
              <p className="text-gray-300">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="testimonials px-6 py-12 mx-6 my-8 bg-gray-900 rounded-xl">
        <h2 className="text-3xl font-bold text-center mb-8">What Our Users Say</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loadingTestimonials ? (
            <Loading />
          ) : errorTestimonials ? (
            <div className="text-red-500">{errorTestimonials}</div>
          ) : (
            testimonials.map((t, idx) => (
              <div
                key={idx}
                className="card p-6 text-center bg-gray-800 hover:bg-gray-700 transition shadow-lg"
              >
                <p className="italic text-gray-200">"{t.quote}"</p>
                <span className="block mt-4 font-semibold text-white">{t.name}</span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* CTA / Contact Section */}
      <section
        id="contact"
        className="cta text-center py-20 px-6 bg-gradient-to-r from-blue-800 via-purple-700 to-orange-500 rounded-xl mx-6 my-8"
      >
        <h2 className="text-4xl font-extrabold mb-4">Ready to streamline your construction projects?</h2>
        <p className="text-lg mb-6 opacity-90">Get started with BuildMate today and take control of your workflow.</p>
        <button className="btn-accent" onClick={handleGetStarted}>
          Get Started
        </button>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white px-6 py-12 mt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h3 className="font-bold text-xl mb-2">BuildMate</h3>
            <p>All-in-one Construction Management System to streamline projects and manage teams.</p>
          </div>

          <div>
            <h3 className="font-bold text-xl mb-2">Quick Links</h3>
            <ul>
              <li><a href="#home" className="hover:text-orange-500">Home</a></li>
              <li><a href="#features" className="hover:text-orange-500">Features</a></li>
              <li><a href="#testimonials" className="hover:text-orange-500">Testimonials</a></li>
              <li><a href="#contact" className="hover:text-orange-500">Contact</a></li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-xl mb-2">Follow Us</h3>
            <div className="flex gap-4">
              <a href="#" aria-label="Twitter" className="hover:text-blue-400"><FaTwitter /></a>
              <a href="#" aria-label="LinkedIn" className="hover:text-blue-600"><FaLinkedin /></a>
              <a href="#" aria-label="Facebook" className="hover:text-blue-800"><FaFacebook /></a>
              <a href="#" aria-label="Instagram" className="hover:text-pink-500"><FaInstagram /></a>
            </div>
          </div>
        </div>

        <div className="text-center mt-8 text-gray-400">
          &copy; 2025 BuildMate. All rights reserved.
        </div>
      </footer>
    </>
  );
}

export default LandingPage;
