import { useState } from 'react';
import { ArrowUpRight, MoveHorizontal } from 'lucide-react';
import { entries, leaderboard, scoredEvents, scores } from './results';
import './Standings.css';

const last = scores.length - 1;
const ceiling = 0.22;
const horizontal = (i: number) => `${100 * i / last}%`;
const vertical = (score: number) => `${100 * (1 - score / ceiling)}%`;

// Build the entire series just once. Only the cursor and the readout move.
const line = scores.map((score, i) => `${i},${220 - Math.round(score * 1000)}`).join(' ');

export function Standings() {
  const [rank, setRank] = useState(entries[0].rank);
  const selected = entries.find(entry => entry.rank === rank);
  const score = scores[rank - 1];
  const left = horizontal(rank - 1);
  const top = vertical(score);

  return (
    <figure className="em-board" aria-label="Explore the final Explaining Markets leaderboard">
      <div className="em-mast">
        <strong>Q4 2026 · Final standings</strong>
        <a href={leaderboard} target="_blank" rel="noreferrer">Official <ArrowUpRight size={14} /></a>
      </div>
      <div className="em-readout">
        <div>
          <span>{selected?.name ?? 'Submission'} · Rank</span>
          <b>#{rank}</b> / {scores.length}
        </div>
        <div>
          <span>Score · ΔR²</span>
          <b>{score.toFixed(3)}</b>
        </div>
      </div>
      <div className="em-plot">
        {[0, .05, .1, .15, .2].map(y => (
          <span key={y} className="em-rule" style={{ top: vertical(y) }}>{y.toFixed(2)}</span>
        ))}
        {[1, 100, 200, 300, scores.length].map(x => (
          <span key={x} className="em-tick" style={{ left: horizontal(x - 1) }}>#{x}</span>
        ))}
        <svg viewBox={`0 0 ${last} 220`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="em-fill" x2="0" y2="1">
              <stop stopColor="#ff6428" />
              <stop offset="1" stopColor="#ff6428" stopOpacity=".08" />
            </linearGradient>
            <pattern id="em-hatch" width="3" height="3" patternUnits="userSpaceOnUse">
              <path d="M0 0V3" stroke="#101921" strokeWidth="1.8" />
            </pattern>
          </defs>
          <polygon points={`0,220 ${line} ${last},220`} fill="url(#em-fill)" />
          <polygon points={`0,220 ${line} ${last},220`} fill="url(#em-hatch)" />
          <polyline points={line} stroke="#ff9059" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" />
        </svg>
        <span className="em-cross" style={{ left }} />
        <span className="em-point" style={{ left, top }} />
        <input type="range" min="1" max={scores.length} value={rank}
          aria-label="Explore by competition rank"
          aria-valuetext={`${selected?.name ?? 'Submission'}, rank ${rank} of ${scores.length}, score ${score.toFixed(3)}`}
          onChange={event => setRank(event.currentTarget.valueAsNumber)} />
      </div>
      <div className="em-hint"><MoveHorizontal size={15} /> Drag across ranks</div>
      <figcaption>
        {entries.map(entry => (
          <button key={entry.rank} type="button" onClick={() => setRank(entry.rank)} aria-pressed={entry === selected}>
            <span>{entry.name} <b>#{entry.rank}</b></span>
            {entry.predictions.toLocaleString('en-US')} / {scoredEvents.toLocaleString('en-US')} forecasts
          </button>
        ))}
      </figcaption>
    </figure>
  );
}
