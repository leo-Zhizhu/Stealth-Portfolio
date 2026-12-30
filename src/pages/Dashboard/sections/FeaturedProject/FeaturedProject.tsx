import { useState } from 'react';
import { Link } from 'react-router-dom';
import { projects } from '../../../../data/projects';
import './FeaturedProject.css';

export function FeaturedProject() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentProject = projects[currentIndex];

  return (
    <div id="projects" className="featured-project-card folder-layout">
      <Link
        className="folder-link"
        to={currentProject.path}
        aria-label={`Open ${currentProject.title}`}
      >
        <div
          className="folder-back"
          style={{ backgroundImage: `linear-gradient(rgb(0 0 0 / 70%), rgb(0 0 0 / 70%)), url(${projects[0].backgroundMap})` }}
        />
        <div className="project-image-wrapper">
          {projects.map((project, index) => (
            <div
              key={project.id}
              className="project-preview"
              data-project={project.id}
              aria-hidden={index !== currentIndex}
            >
              <img
                src={project.image}
                alt={project.title}
                className="project-peek-image"
                loading={index === currentIndex ? 'eager' : 'lazy'}
                fetchPriority={index === currentIndex ? 'auto' : 'low'}
              />
            </div>
          ))}
        </div>

        <div className="folder-front">
          <div className="folder-tab" />
          <div className="folder-glass-cover">
            <div className="folder-header">
              <h3>Featured Project</h3>
            </div>

            {/* Overlapping panels reserve the tallest project's space at each width. */}
            <div className="folder-details" aria-live="polite" aria-atomic="true">
              {projects.map((project, index) => (
                <div key={project.id} className="folder-main-info" aria-hidden={index !== currentIndex}>
                  <h2>{project.title}</h2>
                  <p className="subtitle">{project.subtitle}</p>
                  <div className="folder-tags">
                    {project.tags.map(tag => (
                      <span key={tag} className="folder-tag">{tag}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Link>

      <div className="folder-dots">
        {projects.map((project, index) => (
          <button
            type="button"
            key={project.id}
            aria-label={`Show ${project.title}`}
            aria-pressed={index === currentIndex}
            className="dot"
            onClick={() => setCurrentIndex(index)}
          />
        ))}
      </div>
    </div>
  );
}
