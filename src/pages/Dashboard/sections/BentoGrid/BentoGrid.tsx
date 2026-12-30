import { ResumeCard } from '../ResumeCard/ResumeCard';
import { EducationCard } from '../EducationCard/EducationCard';
import { MediaCard } from '../MediaCard/MediaCard';
import { ExperienceCard } from '../ExperienceCard/ExperienceCard';
import { FeaturedProject } from '../FeaturedProject/FeaturedProject';
import { CompetitionCard } from '../CompetitionCard/CompetitionCard';
import './BentoGrid.css';

export function BentoGrid() {
  return (
    <section className="bento-section">
      <ResumeCard />
      <EducationCard />
      <MediaCard />
      <ExperienceCard />
      <FeaturedProject />
      <CompetitionCard />
    </section>
  );
}
