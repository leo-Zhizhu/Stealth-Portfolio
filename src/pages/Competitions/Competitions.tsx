import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { competitions, type Competition } from '../../data/competitions';
import { mountGlobe } from './globe/motion';
import type { GlobeLayout } from './globe/layout';
import './Competitions.css';

const openingEvent = Math.max(0, competitions.findIndex(event => event.id === '2025cnsh'));
const visits = new Map<string, number>();
for (const { city } of competitions) visits.set(city, (visits.get(city) ?? 0) + 1);
const cities = competitions.map(({ city, date }) =>
  visits.get(city) === 1 ? city : `${city} ’${date.slice(-2)}`,
);

function EventInfo({ event }: { event: Competition }) {
  return (
    <div className="competition-caption" aria-live="polite" aria-atomic="true">
      <article key={event.id}>
        <div className="competition-meta">{event.series} <span>·</span> {event.date}</div>
        <h2>{event.title}</h2>
        <p>{event.intro}</p>
        <div className="competition-links">
          {event.links.map(({ label, href }) => (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer">
              {label} <ArrowUpRight size={15} strokeWidth={1.7} aria-hidden="true" />
            </a>
          ))}
        </div>
      </article>
    </div>
  );
}

type GlobeProps = {
  mode: GlobeLayout;
  index: number;
  onSelect: (index: number) => void;
};

function Globe({ mode, index, onSelect }: GlobeProps) {
  const root = useRef<HTMLDivElement>(null);
  const initial = useRef(index);

  useLayoutEffect(() => mountGlobe(root.current!, mode, initial.current, onSelect), [mode, onSelect]);

  return (
    <div
      className="competition-globe"
      ref={root}
      role="listbox"
      tabIndex={0}
      aria-label="Competition by city"
      aria-describedby="globe-help"
      aria-activedescendant={`city-${competitions[index].id}`}
    >
      <canvas aria-hidden="true" />
      <span id="globe-help" hidden>Drag, scroll, use arrow keys or type a city to choose an event.</span>
      {competitions.map((entry, i) => (
        <span
          key={entry.id}
          id={`city-${entry.id}`}
          className="competition-city"
          data-index={i}
          role="option"
          aria-selected={i === index}
          aria-label={`${entry.city}, ${entry.date}, ${entry.series} ${entry.title}`}
          title={`${entry.title} · ${entry.date}`}
        >
          {cities[i]}
        </span>
      ))}
      <div aria-hidden="true">
        {competitions.map((entry, i) => (
          <span
            className="competition-place"
            key={entry.id}
            data-index={i}
            title={`${entry.city} · ${entry.title}`}
          />
        ))}
        <span className="competition-pin"><span /></span>
      </div>
    </div>
  );
}

export default function Competitions() {
  const [index, setIndex] = useState(openingEvent);
  const [mode, setMode] = useState<GlobeLayout>('globe');

  return (
    <section className="competitions-page" data-layout={mode}>
      <header className="competitions-heading">
        <h1>Competitions</h1>
        <div className="competition-views" role="group" aria-label="Globe view">
          {(['globe', 'horizon'] as const).map(layout => {
            const label = layout === 'globe' ? 'Full globe' : 'Horizon';
            return (
              <button
                type="button"
                key={layout}
                title={label}
                aria-label={label}
                aria-pressed={mode === layout}
                onClick={() => setMode(layout)}
              />
            );
          })}
        </div>
      </header>
      <Globe key={mode} mode={mode} index={index} onSelect={setIndex} />
      <EventInfo event={competitions[index]} />
    </section>
  );
}
