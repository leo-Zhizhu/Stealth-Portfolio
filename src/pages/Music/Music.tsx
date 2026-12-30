import { useLayoutEffect, useRef, useState } from 'react';
import { ListMusic, X } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { openingTrack, tracks } from '../../data/music';
import { arrangements, type Arrangement } from './arrangements';
import { Inspect } from './Inspect';
import { Wall } from './Wall';
import './Music.css';

const number = (i: number) => String(i + 1).padStart(2, '0');

export default function Music() {
  const [params] = useSearchParams();
  const selected = Number(params.get('track')) - 1;
  const track = tracks[selected];
  const [center, setCenter] = useState(track ? selected : openingTrack);
  const [mode, setMode] = useState<Arrangement>('Skewed');
  const list = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { state } = useLocation();

  function select(index: number) {
    list.current?.close();
    setCenter(index);
    navigate(`/music?track=${index + 1}`, {
      replace: !!track,
      state: { fromWall: !track || state?.fromWall },
    });
  }

  function back() {
    if (state?.fromWall) navigate(-1);
    else navigate('/music', { replace: true });
  }

  const step = (delta: number) => select((selected + delta + tracks.length) % tracks.length);

  useLayoutEffect(() => {
    if (!track) return;
    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || list.current?.open) return;
      if (event.key === 'Escape') back();
      if (event.key === 'ArrowLeft') step(-1);
      if (event.key === 'ArrowRight') step(1);
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  return (
    <section className="music-page" aria-label="Music">
      {track ? (
        <Inspect key={track.url} track={track} onBack={back} onStep={step} />
      ) : (
        <>
          <Wall mode={mode} center={center} onCenter={setCenter} onSelect={select} />
          <div className="music-dock" role="group" aria-label="CD arrangement">
            {arrangements.map(name => (
              <button type="button" key={name} aria-pressed={name === mode}
                onClick={() => setMode(name)}>{name}</button>
            ))}
          </div>
        </>
      )}

      <button className="music-index" type="button" aria-label="Track list" aria-haspopup="dialog"
        onClick={() => list.current?.showModal()}>
        {number(track ? selected : center)} <span>/ {tracks.length}</span> <ListMusic size={18} />
      </button>
      <dialog className="music-list" aria-label="Track list" ref={list}
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div>
          <header>Music
            <button className="music-icon" type="button" aria-label="Close list" onClick={() => list.current?.close()}>
              <X size={19} />
            </button>
          </header>
          {tracks.map((song, i) => (
            <button type="button" key={song.url} aria-current={i === (track ? selected : center)}
              onClick={() => select(i)}>
              <small>{number(i)}</small>
              <img src={song.cover} width="40" height="40" loading="lazy" alt="" />
              <span>{song.title}<small>{song.artist}</small></span>
            </button>
          ))}
        </div>
      </dialog>
    </section>
  );
}
