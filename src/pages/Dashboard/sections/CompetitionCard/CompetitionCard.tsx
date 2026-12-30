import { Link } from 'react-router-dom';
import frcCoverImg from '../../../../assets/previews/FRC cover.webp';
import { PixelWave } from '../PixelWave';
import './CompetitionCard.css';

const warmGlobe = () => import('../../../Competitions/Competitions');

export function CompetitionCard() {
  return (
    <Link
      className="stat-card competition-card wave-card"
      onPointerEnter={warmGlobe}
      onFocus={warmGlobe}
      to="/competitions"
      style={{ textDecoration: 'none' }}
    >
      <div
        className="comp-bg-overlay"
        style={{ 
          backgroundImage: `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.7)), url("${frcCoverImg}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      ></div>
      
      <div className="comp-card-content">
        <div className="comp-header">
          <h3>COMPETITIONS</h3>
        </div>
      </div>
      <PixelWave palette="spectrum" />
    </Link>
  );
}
