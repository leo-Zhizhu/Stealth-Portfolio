import { useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import './EducationCard.css';

export function EducationCard() {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate('/education')}
      className="stat-card education-card"
    >
      <div className="education-content">
        <h3>EDUCATION</h3>
        <p>
          Academic History
          <GraduationCap size={16} style={{ marginLeft: '8px', verticalAlign: 'middle' }} />
        </p>
      </div>
    </div>
  );
}
