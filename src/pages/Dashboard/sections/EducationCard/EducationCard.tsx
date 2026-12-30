import { preload } from 'react-dom';
import backgroundMap from '../../../../assets/previews/new_york.webp';
import { useNavigate } from 'react-router-dom';
import './EducationCard.css';

export function EducationCard() {
  const navigate = useNavigate();
  const warmMap = () => preload(backgroundMap, { as: 'image', fetchPriority: 'low' });

  return (
    <div
      onPointerEnter={warmMap}
      onFocus={warmMap}
      onClick={() => navigate('/education')}
      className="stat-card education-card"
    >
      <div className="education-content">
        <h3>EDUCATION</h3>
        <p>Academic History</p>
      </div>
    </div>
  );
}
