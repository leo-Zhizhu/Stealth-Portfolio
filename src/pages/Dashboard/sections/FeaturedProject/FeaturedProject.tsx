import { useEffect, useRef, useState } from 'react';
import { useInView, usePageInView } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { projects } from '../../../../data/projects';
import { warmProject } from '../../../Projects/loadProject';
import './FeaturedProject.css';

const PROJECT_DURATION_MS = 6000;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function FeaturedProject() {
  const cover = useRef<HTMLDivElement>(null);
  const coverVisible = useInView(cover);
  const pageVisible = usePageInView();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !matchMedia(REDUCED_MOTION).matches);
  const [hovered, setHovered] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const autoAdvance = playing && coverVisible && pageVisible && !hovered && !keyboardFocus;
  const currentProject = projects[currentIndex];
  const nextIndex = (currentIndex + 1) % projects.length;
  const previousIndex = (currentIndex + projects.length - 1) % projects.length;
  const PlaybackIcon = playing ? Pause : Play;
  const playbackLabel = playing ? 'Pause automatic switching' : 'Start automatic switching';

  useEffect(() => {
    const motion = matchMedia(REDUCED_MOTION);
    const update = () => setPlaying(!motion.matches);
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  // Give each project a full reading interval, including after manual navigation.
  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setTimeout(() => setCurrentIndex(nextIndex), PROJECT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [autoAdvance, nextIndex]);

  function togglePlayback() {
    setPlaying(!playing);
    // An explicit Play should work even while the button is hovered or focused.
    setHovered(false);
    setKeyboardFocus(false);
  }

  return (
    <div
      id="projects"
      className="featured-project-card folder-layout"
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured projects"
      onPointerEnter={event => setHovered(event.pointerType === 'mouse')}
      onPointerLeave={() => setHovered(false)}
      onFocus={event => setKeyboardFocus(event.target.matches(':focus-visible'))}
      onBlur={() => setKeyboardFocus(false)}
    >
      <Link
        className="folder-link"
        to={currentProject.path}
        onPointerEnter={() => warmProject(currentProject.id)}
        onPointerDown={() => warmProject(currentProject.id)}
        onFocus={() => warmProject(currentProject.id)}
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
          <div ref={cover} className="folder-glass-cover">
            <div className="folder-header">
              <h3>Featured Project</h3>
            </div>

            {/* Overlapping panels reserve the tallest project's space at each width. */}
            <div className="folder-details" aria-live={autoAdvance ? 'off' : 'polite'} aria-atomic="true">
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

      <div className="project-controls">
        <button type="button" aria-label="Previous project" onClick={() => setCurrentIndex(previousIndex)}>
          <ChevronLeft size={24} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <span className="project-counter">{currentIndex + 1} / {projects.length}</span>
        <button type="button" aria-label="Next project" onClick={() => setCurrentIndex(nextIndex)}>
          <ChevronRight size={24} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>

      <div className="folder-dots">
        <button
          type="button"
          className="project-playback"
          aria-label={playbackLabel}
          title={playbackLabel}
          onClick={togglePlayback}
        >
          <PlaybackIcon size={14} fill="currentColor" pointerEvents="none" aria-hidden="true" />
        </button>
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
