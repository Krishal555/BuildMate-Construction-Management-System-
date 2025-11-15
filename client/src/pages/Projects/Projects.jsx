// src/pages/Projects/Projects.jsx
import React, { useEffect, useState } from "react";
import DashboardNavbar from "../../components/navbar/DashboardNavbar.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getProjects } from "../../services/dashboardService.js";
import "../../styles/projects.css";

const Projects = () => {
  const [user, setUser] = useState(undefined);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (!storedUser) setUser(null);
    else setUser(storedUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      setLoading(true);
      const token = localStorage.getItem("token");
      const data = await getProjects(token);
      if (data.error) setError(data.error);
      else setProjects(data.projects);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return <p>You are not authorized.</p>;

  return (
    <div className="projects-container fade-in">
      <DashboardNavbar user={user} setUser={setUser} />
      <main className="projects-main">
        <h1 className="projects-title">Projects</h1>

        {loading && <Loading message="Loading projects..." />}
        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {!loading && !error && projects.length === 0 && <p className="info-text">No projects found.</p>}

        <div className="projects-grid">
          {projects.map((project) => (
            <div key={project.id} className="project-card">
              <h3 className="project-name">{project.name}</h3>
              <p className="project-details">
                Status: {project.status}<br/>
                Budget: ${project.budget}<br/>
                Start: {project.startDate}<br/>
                End: {project.endDate}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Projects;
