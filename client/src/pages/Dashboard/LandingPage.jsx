import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import LandingNavbar from "../../components/navbar/LandingNavbar.jsx";
import Card from "../../components/card/Card.jsx";
import Footer from "../../components/ui/footer/footer.jsx";
import Loading from "../../components/ui/loading/loading.jsx";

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
        className="py-32 px-6 sm:px-12 bg-gradient-to-r from-blue-800 via-purple-700 to-orange-500 text-white text-center"
      >
        <h1 className="text-5xl sm:text-6xl font-extrabold mb-6">
          BuildMate
        </h1>

        <p className="text-lg sm:text-xl max-w-3xl mx-auto mb-10 opacity-90">
          All-in-one Construction Management System to streamline projects,
          manage materials, and track contractors.
        </p>

        <button
          onClick={handleGetStarted}
          className="px-10 py-4 rounded-xl text-lg sm:text-xl font-semibold bg-white text-gray-900 hover:scale-105 hover:shadow-xl transition-all duration-300"
        >
          Get Started
        </button>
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
      <section className="py-16 px-6 sm:px-12 max-w-7xl mx-auto bg-gray-900 rounded-2xl">
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-12">
          Key Features
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              title: "Project Management",
              desc: "Manage all your projects efficiently with timelines, tasks, and updates.",
            },
            {
              title: "Material Inventory",
              desc: "Keep track of materials in real-time and optimize usage.",
            },
            {
              title: "Contractor Updates",
              desc: "Receive timely updates from contractors and workers.",
            },
            {
              title: "Reporting & Analytics",
              desc: "Generate detailed reports to track progress and performance.",
            },
            {
              title: "Task Automation",
              desc: "Automate repetitive tasks and reminders to save time.",
            },
            {
              title: "Mobile Access",
              desc: "Monitor projects and inventory on the go with our mobile app.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="p-6 text-center bg-gray-800 rounded-2xl shadow hover:shadow-2xl transition-all duration-300"
            >
              <h3 className="font-semibold text-xl mb-3">
                {feature.title}
              </h3>
              <p className="text-gray-300 text-sm sm:text-base">
                {feature.desc}
              </p>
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
                <p className="italic text-gray-200 mb-4">
                  "{t.quote}"
                </p>
                <span className="block font-semibold text-white">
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
        className="py-20 px-6 sm:px-12 max-w-7xl mx-auto text-center bg-gradient-to-r from-blue-800 via-purple-700 to-orange-500 rounded-2xl my-12"
      >
        <h2 className="text-4xl sm:text-5xl font-extrabold mb-6">
          Ready to streamline your construction projects?
        </h2>

        <p className="text-lg sm:text-xl mb-10 opacity-90">
          Get started with BuildMate today and take control of your workflow.
        </p>

        <button
          onClick={handleGetStarted}
          className="px-10 py-4 rounded-xl text-lg sm:text-xl font-semibold bg-white text-gray-900 hover:scale-105 hover:shadow-xl transition-all duration-300"
        >
          Get Started
        </button>
      </section>

      <Footer />
    </>
  );
}

export default LandingPage;
