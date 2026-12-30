import { Link } from 'react-router-dom';
import { warmMusic } from '../../../Music/loadMusic';
import preview from '../../../../assets/music/wall.webp';
import { PixelWave } from '../PixelWave';
import './MusicCard.css';

export function MusicCard() {
  return (
    <section id="music" aria-label="Music">
      <Link className="stat-card music-card wave-card" to="/music"
        onPointerEnter={warmMusic} onFocus={warmMusic} onPointerDown={warmMusic}>
        <img src={preview} alt="" loading="lazy" decoding="async" />
        <h3>MUSIC</h3>
        <PixelWave palette="cool" />
      </Link>
    </section>
  );
}
