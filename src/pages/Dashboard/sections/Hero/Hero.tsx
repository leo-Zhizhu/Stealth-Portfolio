import { useEffect, useLayoutEffect, useRef } from 'react';
import { startParticleName } from './particleName';
import { startShoal } from './shoal';
import './Hero.css';

const techStack = [
  'C++', 'Python', 'Rust', 'Go', 'TypeScript', 'C#', 'React',
  'PyTorch', 'Robotic Perception', 'ROS 2', 'Edge Deployment', 'LLM', 'LangGraph',
  'PostgreSQL', 'Redis', 'Kubernetes', 'AWS', 'Linux', 'Distributed Systems', 'High Performance System',
];

export function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const name = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvas.current) return startShoal(canvas.current);
  }, []);

  useLayoutEffect(() => {
    if (name.current) return startParticleName(name.current);
  }, []);

  return (
    <section className="hero-section" aria-labelledby="hero-name">
      <canvas ref={canvas} className="hero-shoal" aria-hidden="true" />
      <div className="dashboard-intro">
        <h1 id="hero-name">
          <span>Zhu (Leo) Zhi</span>
          <canvas ref={name} className="hero-name-particles" aria-hidden="true" />
        </h1>
        <p className="hero-tagline">
          <span>Software Engineer</span>
          <span aria-hidden="true"> | </span>
          <span>Machine Learning Engineer</span>
          <span aria-hidden="true" hidden> | </span>
          <span>Robotics Engineer</span>
          <span aria-hidden="true"> | </span>
          <span>Quantitative Developer</span>
        </p>
        <p className="hero-description">
          I build industrial-level software systems with high performance and reliability.
          I honor gracious professionalism, and the most important thing is that I get things
          done and learn new things every day. Currently open to internships, hackathons,
          collaborations, coffee chats, and casual connections.
        </p>
        <blockquote className="hero-quotes">
          <p>“Be guided by beauty.”</p>
          <p>“It is a genuine sacrifice to part from one's ingenuities, no matter how contorted.”</p>
        </blockquote>
        <ul className="hero-tech-stack" aria-label="Technology stack">
          {techStack.map(tech => <li className="tech-tag" key={tech}>{tech}</li>)}
        </ul>
      </div>
    </section>
  );
}
