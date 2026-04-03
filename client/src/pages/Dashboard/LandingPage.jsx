import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import LandingNavbar from "../../components/navbar/LandingNavbar.jsx";
import Card from "../../components/card/Card.jsx";
import Footer from "../../components/ui/footer/footer.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import {
  Construction,
  Package,
  HardHat,
  BarChart3,
  Bot,
  Smartphone
} from "lucide-react";

// Simulated fetch functions
const fetchStats = async () =>
  new Promise((resolve) =>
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

const fetchTestimonials = async () =>
  new Promise((resolve) =>
    setTimeout(
      () =>
        resolve([
          {
            quote: "BuildMate has streamlined our construction workflow.",
            name: "John Doe, Project Manager",
          },
          {
            quote: "Tracking materials and contractors has never been easier.",
            name: "Jane Smith, Contractor",
          },
          {
            quote: "A must-have tool for construction teams of any size!",
            name: "Michael Brown, Site Supervisor",
          },
        ]),
      1000
    )
  );

function LandingPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);
  const [errorStats, setErrorStats] = useState(null);
  const [errorTestimonials, setErrorTestimonials] = useState(null);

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

  const handleGetStarted = () => navigate("/register");

  return (
    <>
      <LandingNavbar />

      {/* Hero Section */}
      <section
        id="home"
        className="relative pt-40 pb-32 px-6 sm:px-12 bg-background text-foreground text-center overflow-hidden"
      >
        {/* Background glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-full bg-primary/20 blur-[120px] rounded-full -z-10 pointer-events-none"></div>

        <h1 className="text-5xl sm:text-7xl font-extrabold mb-6 animate-fade-up">
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">BuildMate</span>
        </h1>

        <p className="text-lg sm:text-xl max-w-3xl mx-auto mb-10 text-foreground-muted animate-fade-in delay-150">
          The all-in-one Construction Management System designed to streamline your projects,
          manage resources efficiently, and keep your teams synchronized.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in delay-300">
          <button
            onClick={handleGetStarted}
            className="btn btn-accent px-10 py-4 text-lg"
          >
            Get Started Free
          </button>
          <button
            onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
            className="btn btn-secondary px-10 py-4 text-lg"
          >
            Learn More
          </button>
        </div>
      </section>

      {/* Stats Section */}
      <section
        id="features"
        className="py-16 px-6 sm:px-12 max-w-7xl mx-auto"
      >
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-12">
          Our Stats
        </h2>

        {loadingStats ? (
          <Loading />
        ) : errorStats ? (
          <div className="text-red-500 text-center">{errorStats}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <Card
                key={stat.title}
                title={stat.title}
                value={stat.value}
              />
            ))}
          </div>
        )}
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 sm:px-12 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Key Features</h2>
          <p className="text-foreground-muted max-w-2xl mx-auto">Powerful tools designed for the modern construction industry.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { title: "Project Management", desc: "Manage all your projects efficiently with timelines, tasks, and updates.", icon: <Construction size={40} /> },
            { title: "Material Inventory", desc: "Keep track of materials in real-time and optimize usage.", icon: <Package size={40} /> },
            { title: "Contractor Updates", desc: "Receive timely updates from contractors and workers on the ground.", icon: <HardHat size={40} /> },
            { title: "Reporting & Analytics", desc: "Generate detailed reports to track progress and performance.", icon: <BarChart3 size={40} /> },
            { title: "Task Automation", desc: "Automate repetitive tasks and reminders to save valuable time.", icon: <Bot size={40} /> },
            { title: "Mobile Access", desc: "Monitor projects and inventory on the go with our mobile app.", icon: <Smartphone size={40} /> },
          ].map((feature) => (
            <div key={feature.title} className="card p-8 group">
              <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">{feature.icon}</div>
              <h3 className="font-bold text-xl mb-3 text-foreground">{feature.title}</h3>
              <p className="text-foreground-muted text-sm sm:text-base leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials Section */}
      <section
        id="testimonials"
        className="py-16 px-6 sm:px-12 max-w-7xl mx-auto"
      >
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-12">
          What Our Users Say
        </h2>

        {loadingTestimonials ? (
          <Loading />
        ) : errorTestimonials ? (
          <div className="text-red-500 text-center">
            {errorTestimonials}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t, idx) => (
              <div
                key={idx}
                className="p-6 text-center bg-gray-800 rounded-2xl shadow hover:shadow-xl transition"
              >
                <p className="italic text-foreground-muted opacity-90 mb-4">
                  "{t.quote}"
                </p>
                <span className="block font-semibold text-foreground">
                  {t.name}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CTA Section */}
      <section
        id="contact"
        className="py-24 px-6 sm:px-12 max-w-7xl mx-auto text-center"
      >
        <div className="card p-12 bg-gradient-to-br from-primary/20 to-accent/20 border-primary/20">
          <h2 className="text-4xl sm:text-5xl font-extrabold mb-6">
            Ready to streamline your work?
          </h2>

          <p className="text-lg sm:text-xl mb-10 text-foreground-muted opacity-80 max-w-2xl mx-auto">
            Get started with BuildMate today and take full control of your construction workflow.
          </p>

          <button
            onClick={handleGetStarted}
            className="btn btn-accent px-12 py-5 text-xl"
          >
            Create Your Account
          </button>
        </div>
      </section>

      <Footer />
    </>
  );
}

export default LandingPage;
