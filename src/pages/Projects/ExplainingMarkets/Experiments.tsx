import { useState } from 'react';

// Changes and paired 95% intervals in percentage points of ΔR². The two
// studies use different events. Only compare rows within the same study.
const preview = [
  { label: 'Narrative20', gain: 4.48, low: 1.63, high: 6.86 },
  { label: 'Compact B', gain: 3, low: -.07, high: 5.15 },
];
const leader = [
  { label: 'vs. Narrative20', gain: .20, low: -3.76, high: 3.38 },
  { label: 'vs. Compact B', gain: -1.10, low: -4.19, high: 2.23 },
];

function signed(n: number) {
  return (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n).toFixed(2);
}

export function Effects({ study }: { study: 'preview' | 'leader' }) {
  const [row, setRow] = useState(0);
  const isPreview = study === 'preview';
  const results = isPreview ? preview : leader;
  const title = isPreview ? 'Adding the official preview' : 'GEPA leader against each live strategy';
  const ticks = isPreview ? [-2, 0, 2, 4, 6, 8] : [-6, -4, -2, 0, 2, 4, 6];
  const x = (v: number) => `${100 * (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0])}%`;
  const selected = results[row];

  return (
    <figure className="la-timing em-effects" aria-label={title}>
      <div className="la-timing-heading">
        <strong>{title}</strong>
        <span>{isPreview ? 800 : 168} events · ΔR² change in percentage points</span>
      </div>
      <div className="em-effect-scale" aria-hidden="true">
        {ticks.map(v => <span key={v} style={{ left: x(v) }}>{v > 0 ? '+' : ''}{v}</span>)}
      </div>
      {results.map(({ label, gain, low, high }, i) => (
        <button className="em-effect" type="button" key={label} aria-pressed={row === i} onClick={() => setRow(i)}
          aria-label={`${label}, change ${gain} points, 95% interval ${low} to ${high}`}>
          {label}
          <span>
            <i className="em-null" style={{ left: x(0) }} />
            <i className="em-interval" style={{ left: x(low), right: `calc(100% - ${x(high)})` }} />
            <i className="em-estimate" style={{ left: x(gain) }} />
          </span>
          <b>{signed(gain)}</b>
        </button>
      ))}
      <figcaption aria-live="polite">
        <strong>{selected.label} · 95% interval from {signed(selected.low)} to {signed(selected.high)} points</strong>
        {selected.low > 0
          ? 'The entire range is above zero. The improvement held up when I resampled whole release dates.'
          : 'The range crosses zero. These events are compatible with both a gain and a loss.'}
      </figcaption>
    </figure>
  );
}
