import bonsai from '../assets/projects/bonsai.webp';
import explainingMarkets from '../assets/projects/explaining-markets.webp';
import langAlpha from '../assets/projects/langalpha.webp';
import sunlightCity from '../assets/projects/sunlightcity1.webp';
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
    id: 'bev-perception',
    title: 'BEV Perception Pipeline',
    subtitle: 'Real-time data curation for agricultural robots at Bonsai Robotics',
    description: 'An onboard system uses a bird’s-eye view of the orchard to choose which sensor recordings to save for review.',
    tags: ['C++', 'ROS 2', 'PyTorch', 'TensorRT'],
    image: bonsai,
    backgroundMap: newYorkContrast,
    color: '#fa501d',
    path: '/projects/bev-perception'
  },
  {
    id: 'explaining-markets',
    title: 'Explaining Markets',
    subtitle: 'Two top-125 entries in Optiver’s live earnings prediction challenge',
    description: 'Tower and Renaissance read earnings reports and forecast how each stock will move relative to its peers.',
    tags: ['Python', 'Modal', 'PostgreSQL', 'Redis', 'React'],
    image: explainingMarkets,
    backgroundMap: newYork,
    color: '#fa501d',
    path: '/projects/explaining-markets'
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
    id: 'sunlightcity',
    title: 'Sunlight City',
    subtitle: 'Distributed sunlight simulation for shade-aware walking routes',
    description: 'A cluster of 54 Unity workers and nine PostgreSQL data shards maps sunlight across Manhattan for pedestrian routing.',
    tags: ['C#', 'Unity', 'Python', 'Kubernetes', 'PostgreSQL', 'PostGIS'],
    image: sunlightCity,
    backgroundMap: newYorkContrast,
    color: '#FF6B6B',
    path: '/projects/sunlightcity'
  }
];
