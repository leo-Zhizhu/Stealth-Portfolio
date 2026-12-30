import { Hero } from './sections/Hero/Hero';
import { BentoGrid } from './sections/BentoGrid/BentoGrid';
import { MusicCard } from './sections/MusicCard/MusicCard';
import './Dashboard.css';

export function Dashboard() {
  return (
    <div className="dashboard-container">
      <div className="dashboard-background-map"></div>
      <div className="dashboard-content">
        <Hero />
        <div>
          <BentoGrid />
          <MusicCard />
        </div>
      </div>
    </div>
  );
}
