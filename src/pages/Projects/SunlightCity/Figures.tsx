// The 09:00–14:00 columns from docs/assets/exposure_heatmap_light.svg (12-date run).
const exposure: [string, number[]][] = [
  ['Jan', [30, 34, 38, 41, 47, 54]],
  ['Feb', [38, 40, 43, 47, 53, 59]],
  ['Mar', [61, 52, 51, 55, 62, 62]],
  ['Apr', [79, 70, 65, 68, 72, 63]],
  ['May', [79, 85, 79, 80, 78, 66]],
  ['Jun', [74, 89, 89, 88, 83, 71]],
  ['Jul', [71, 88, 90, 89, 85, 73]],
  ['Aug', [73, 86, 83, 83, 81, 70]],
  ['Sep', [80, 75, 70, 72, 74, 63]],
  ['Oct', [65, 56, 56, 61, 67, 56]],
  ['Nov', [43, 44, 46, 52, 60, 50]],
  ['Dec', [33, 37, 40, 45, 50, 51]],
];

export function ExposureHeatmap() {
  return (
    <figure className="diagram">
      <h4>Share of Manhattan sample points in direct sun (%)</h4>
      <table className="sun-heatmap" aria-label="Percent of points in sunlight by month and hour">
        <thead>
          <tr>
            <th scope="col">Hour</th>
            {[9, 10, 11, 12, 13, 14].map(hour => (
              <th key={hour} scope="col">{hour.toString().padStart(2, '0')}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {exposure.map(([month, hours]) => (
            <tr key={month}>
              <th scope="row">{month}</th>
              {hours.map((percent, hour) => (
                <td key={hour} style={{
                  backgroundColor: `hsl(${56 - percent * 0.54} 87% ${116 - percent * 0.85}%)`,
                  color: percent >= 82 ? '#fff' : '#080808',
                }}>{percent}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>Desktop run, sampled on the first of each month from 09:00 to 14:00 local standard time.</figcaption>
    </figure>
  );
}

// In a three-cell-wide crossing, the center lines are two steps from the blocked cells.
const crossing = Array.from({ length: 81 }, (_, i) => {
  const offset = Math.min(Math.abs(i % 9 - 4), Math.abs(Math.floor(i / 9) - 4));
  return Math.max(0, 2 - offset);
});

export function RoadGrid() {
  return (
    <figure className="diagram">
      <div className="grid-viz" aria-hidden="true">
        {['Walkable cells', 'BFS distance', 'Centerlines'].map((title, stage) => (
          <div key={title}>
            <h4>{title}</h4>
            <div className="road-grid">
              {crossing.map((distance, i) => (
                <span key={i} className={distance === 2 && stage > 0 ? 'ridge' : distance ? 'road' : ''}>
                  {stage === 1 && distance}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <figcaption>
        At this crossing, the green cells sit two steps from the nearest obstacle.
        Their centerlines meet at a single junction.
      </figcaption>
    </figure>
  );
}

const points = 365133;
const stepsPerDay = 360;
const desktopRate = points * stepsPerDay * 12 / (6 * 3600);
const batchedRate = desktopRate * 3;
const workerRate = batchedRate * 1.35;
const workerRates = [
  ['One ray at a time', desktopRate],
  ['Batched rays', batchedRate],
  ['Batched by section', workerRate],
] as const;

export function WorkerRates() {
  return (
    <figure className="diagram worker-rates">
      <h4>Observations per second on one worker</h4>
      {workerRates.map(([label, rate]) => (
        <div className="chart-row" key={label}>
          <span>{label}</span>
          <div className="chart-track">
            <div className="chart-bar" style={{ width: `${100 * rate / workerRate}%` }} />
          </div>
          <strong>{Math.round(rate).toLocaleString('en-US')}</strong>
        </div>
      ))}
      <figcaption>Batching tripled throughput. Keeping nearby rays together added another 1.35×, for a 4.05× gain per worker.</figcaption>
    </figure>
  );
}

export function CacheLine() {
  return (
    <figure className="diagram">
      <h4>What fits in one 64-byte cache line?</h4>
      <div className="origin-line" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i}><span>x</span><span>y</span><span>z</span></span>
        ))}
        <span>x</span>
      </div>
      <figcaption>
        Each coordinate takes four bytes. Starting at a cache line boundary, five
        complete ray origins fit alongside the first coordinate of the sixth.
      </figcaption>
    </figure>
  );
}
