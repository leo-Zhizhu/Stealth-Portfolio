import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import './CaseStudy.css';

interface SectionNavProps {
  title: string;
  sections: { id: string; label: string }[];
}

export function SectionNav({ title, sections }: SectionNavProps) {
  const [activeSection, setActiveSection] = useState('intro');

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
      }
    }, { rootMargin: '-10% 0px -75% 0px' });

    for (const { id } of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [sections]);

  return (
    <aside className="side-nav">
      <nav aria-label={`${title} sections`}>
        <ul>
          {sections.map(({ id, label }, i) => (
            <motion.li
              key={id}
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              className={activeSection === id ? 'active' : ''}
            >
              <a
                href={`#${id}`}
                aria-current={activeSection === id ? 'location' : undefined}
                onClick={event => {
                  event.preventDefault();
                  setActiveSection(id);
                  document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
                }}
              >
                <span className="dot" />
                <span className="nav-label">{label}</span>
              </a>
            </motion.li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

interface ProjectHeroProps {
  title: string;
  role: string;
  company: string;
  timeline: string;
  stack: string;
  repository: string;
  linkLabel?: string;
  preview: ReactNode;
  children: ReactNode;
}

export function ProjectHero({ title, role, company, timeline, stack, repository, linkLabel = 'View on GitHub', preview, children }: ProjectHeroProps) {
  return (
    <div className="project-hero">
      <motion.div
        initial={{ y: 10, opacity: 0.65 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="hero-content"
      >
        <h1>{title}</h1>
        <p className="lead">{children}</p>
        <div className="project-meta">
          <div className="meta-item">
            <span className="label">Role</span>
            <span className="value">{role}</span>
            <span className="company">{company}</span>
          </div>
          <div className="meta-item">
            <span className="label">Timeline</span>
            <span className="value">{timeline}</span>
          </div>
          <div className="meta-item stack">
            <span className="label">Tech Stack</span>
            <span className="value">{stack}</span>
          </div>
        </div>
        <a className="source-link" href={repository} target="_blank" rel="noreferrer">
          {linkLabel} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </motion.div>
      <div className="hero-image-container">{preview}</div>
    </div>
  );
}
