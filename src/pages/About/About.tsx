import { Link } from 'react-router-dom';
import { Hero } from '../Dashboard/sections/Hero/Hero';

export function About() {
  return (
    <div className="dashboard-container">
      <div className="dashboard-content">
        <Hero />
        <nav aria-label="More about Leo" className="about-links">
          <Link to="/education">Education</Link>
          <Link to="/dashboard#projects">Featured projects</Link>
          <Link to="/dashboard#message">Leave a message</Link>
        </nav>
      </div>
    </div>
  );
}
