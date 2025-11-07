import React from "react";
import Card from "../../components/card/Card";
import { FaTwitter, FaLinkedin, FaFacebook, FaInstagram } from "react-icons/fa";

function LandingPage() {
  const stats = [
    { title: "Total Projects", value: "12" },
    { title: "Ongoing Projects", value: "5" },
    { title: "Materials in Stock", value: "234" },
    { title: "Contractors", value: "8" },
  ];

  const features = [
    { title: "Project Management", desc: "Manage all your projects efficiently with timelines, tasks, and updates." },
    { title: "Material Inventory", desc: "Keep track of materials in real-time and optimize usage." },
    { title: "Contractor Updates", desc: "Receive timely updates from contractors and workers." },
    { title: "Reporting & Analytics", desc: "Generate detailed reports to track progress and performance." },
    { title: "Task Automation", desc: "Automate repetitive tasks and reminders to save time." },
    { title: "Mobile Access", desc: "Monitor projects and inventory on the go with our mobile app." },
  ];

  const testimonials = [
    { quote: "BuildMate has streamlined our construction workflow.", name: "John Doe, Project Manager" },
    { quote: "Tracking materials and contractors has never been easier.", name: "Jane Smith, Contractor" },
    { quote: "A must-have tool for construction teams of any size!", name: "Michael Brown, Site Supervisor" },
  ];

  const processSteps = [
    { step: "1. Create Project", desc: "Set up your project details and timelines easily." },
    { step: "2. Assign Tasks", desc: "Assign tasks to team members and track progress." },
    { step: "3. Track Materials", desc: "Monitor inventory and ensure nothing is wasted." },
    { step: "4. Generate Reports", desc: "Get detailed analytics to improve project efficiency." },
  ];

  return (
    <>
      {/* Hero Section */}
      <section id="home" className="hero text-center py-32 px-6 bg-gradient-to-r from-blue-800 via-purple-700 to-orange-500 text-white">
        <h1 className="text-5xl font-extrabold mb-4">BuildMate</h1>
        <p className="text-xl mb-8 opacity-90">
          All-in-one Construction Management System to streamline projects, manage materials, and track contractors.
        </p>
        <div className="flex justify-center gap-4 flex-wrap">
          <button className="btn-primary">Learn More</button>
          <button className="btn-accent">Get Started</button>
        </div>
      </section>

      {/* Stats Section */}
      <section className="cards grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 px-6 py-12">
        {stats.map((stat) => (
          <Card key={stat.title} title={stat.title} value={stat.value} />
        ))}
      </section>

      {/* Features Section */}
      <section id="features" className="features px-6 py-12 bg-gray-900 rounded-xl mx-6 my-8">
        <h2 className="text-3xl font-bold text-center mb-8">Key Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div key={feature.title} className="card p-6 text-center hover:shadow-xl transition">
              <h3 className="font-semibold text-xl mb-2">{feature.title}</h3>
              <p className="text-gray-300">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="process px-6 py-12 mx-6 my-8">
        <h2 className="text-3xl font-bold text-center mb-8">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-center">
          {processSteps.map((step) => (
            <div key={step.step} className="bg-gray-800 p-6 rounded-xl shadow-lg hover:shadow-xl transition">
              <h3 className="font-bold text-xl mb-2 text-yellow-400">{step.step}</h3>
              <p className="text-gray-300">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="testimonials px-6 py-12 mx-6 my-8 bg-gray-900 rounded-xl">
        <h2 className="text-3xl font-bold text-center mb-8">What Our Users Say</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, idx) => (
            <div key={idx} className="card p-6 text-center bg-gray-800 hover:bg-gray-700 transition shadow-lg">
              <p className="italic text-gray-200">"{t.quote}"</p>
              <span className="block mt-4 font-semibold text-white">{t.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* CTA / Contact Section */}
      <section id="contact" className="cta text-center py-20 px-6 bg-gradient-to-r from-blue-800 via-purple-700 to-orange-500 rounded-xl mx-6 my-8">
        <h2 className="text-4xl font-extrabold mb-4">Ready to streamline your construction projects?</h2>
        <p className="text-lg mb-6 opacity-90">Get started with BuildMate today and take control of your workflow.</p>
        <button className="btn-accent">Get Started</button>
      </section>

      {/* Footer */}
      <footer>
        <div>
          <h3>BuildMate</h3>
          <p>All-in-one Construction Management System to streamline projects and manage teams.</p>
        </div>

        <div>
          <h3>Quick Links</h3>
          <ul>
            <li><a href="#home">Home</a></li>
            <li><a href="#features">Features</a></li>
            <li><a href="#testimonials">Testimonials</a></li>
            <li><a href="#contact">Contact</a></li>
          </ul>
        </div>

        <div>
          <h3>Resources</h3>
          <ul>
            <li><a href="#">Blog</a></li>
            <li><a href="#">Support</a></li>
            <li><a href="#">FAQ</a></li>
            <li><a href="#">Documentation</a></li>
          </ul>
        </div>

        <div>
          <h3>Follow Us</h3>
          <div className="socials">
            <a href="#" aria-label="Twitter"><FaTwitter /></a>
            <a href="#" aria-label="LinkedIn"><FaLinkedin /></a>
            <a href="#" aria-label="Facebook"><FaFacebook /></a>
            <a href="#" aria-label="Instagram"><FaInstagram /></a>
          </div>
        </div>

        <div className="footer-bottom">
          &copy; 2025 BuildMate. All rights reserved.
        </div>
      </footer>
    </>
  );
}

export default LandingPage;
