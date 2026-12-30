import sunlightCity from '../assets/projects/sunlightcity1.webp';
import langAlpha from '../assets/projects/langalpha.webp';
import nebulaFlow from '../assets/projects/nebulaflow.webp';
import quantumVision from '../assets/projects/quantumvision.webp';
import newYork from '../assets/citymaps/new_york.webp';
import newYorkContrast from '../assets/citymaps/new_york_contrast.webp';

export interface Project {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  image: string;
  backgroundMap: string;
  color: string;
  path: string;
}

export const projects: Project[] = [
  {
    id: 'sunlightcity',
    title: 'Sunlight City',
    subtitle: 'Distributed sunlight simulation for shade-aware walking routes',
    description: 'A cluster of 54 Unity workers and nine PostgreSQL data shards maps sunlight across Manhattan for pedestrian routing.',
    tags: ['C#', 'Unity', 'Python', 'Kubernetes', 'PostgreSQL', 'PostGIS'],
    image: sunlightCity,
    backgroundMap: newYorkContrast,
    color: '#FF6B6B',
    path: '/projects/sunlightcity'
  },
  {
    id: 'langalpha',
    title: 'LangAlpha',
    subtitle: 'A persistent workspace for financial research agents',
    description: 'Agents run code on market data, keep research across sessions and stream the evidence back to the analyst.',
    tags: ['Python', 'FastAPI', 'React', 'Redis', 'PostgreSQL'],
    image: langAlpha,
    backgroundMap: newYork,
    color: '#ff5724',
    path: '/projects/langalpha'
  },
  {
    id: 'nebulaflow',
    title: 'Nebula Flow',
    subtitle: 'Distributed stream processing engine',
    description: 'High-throughput, low-latency data processing engine for real-time analytics at scale.',
    tags: ['Go', 'Kubernetes', 'gRPC', 'Redis'],
    image: nebulaFlow,
    backgroundMap: newYork,
    color: '#4ECDC4',
    path: '/projects/nebulaflow'
  },
  {
    id: 'quantum-vision',
    title: 'Quantum Vision',
    subtitle: 'AI-powered medical imaging diagnostics',
    description: 'Deep learning models for early detection of neurological conditions through advanced MRI analysis.',
    tags: ['PyTorch', 'React', 'TypeScript', 'AWS'],
    image: quantumVision,
    backgroundMap: newYorkContrast,
    color: '#45B7D1',
    path: '/projects/quantumvision'
  }
];
