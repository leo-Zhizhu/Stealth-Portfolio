import { useState } from 'react';
import { ArrowLeftRight, ArrowRight, Database, ListChecks } from 'lucide-react';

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

export function ShardDiagram() {
  return (
    <figure className="diagram">
      <h4>One edge across two sections</h4>
      <svg className="street-section" viewBox="0 0 520 225" role="img" aria-label="The street crosses from A into B. Its midpoint is in A, which owns every point. A building in B shades points in both sections.">
        <rect x="0" y="0" width="300" height="225" fill="#f3f4f6" />
        <rect x="300" y="0" width="220" height="225" fill="#fff3e3" />
        <path d="M300 0V225" stroke="#9c8b7d" strokeDasharray="4 5" />
        <text x="18" y="28">Section A</text>
        <text x="318" y="28">Section B</text>
        <circle cx="472" cy="36" r="15" fill="#ffb238" />
        <path d="M217 159L472 36" stroke="#df9835" strokeWidth="2" strokeDasharray="5 4" />
        <path d="M217 159L367 87L367 159Z" fill="#404858" opacity=".12" />
        <path d="M367 159V87H407V108H432V159Z" fill="#414757" />
        <path d="M379 98V145M393 98V145M416 118V145" stroke="#798291" strokeDasharray="6" strokeWidth="6" />
        <path d="M32 159H352" stroke="#414757" strokeWidth="3" />
        {Array.from({ length: 17 }, (_, i) => (
          <circle key={i} cx={32 + i * 20} cy="159" r="5.5" stroke="white" strokeWidth="1.5" fill={i < 10 ? '#ed9131' : '#414757'} />
        ))}
        <path d="M192 170V188" stroke="#222" />
        <text x="192" y="208" textAnchor="middle">Midpoint</text>
        <text x="78" y="195" textAnchor="middle">Sun</text>
        <text x="265" y="195" textAnchor="middle">Shade</text>
      </svg>
      <figcaption>The midpoint puts every sample on this edge in section A. A building in B still shades points on both sides.</figcaption>
    </figure>
  );
}

// Mirrors distributed/orchestrator/model.py. Only full worker slots contribute
// two streams each, and an instance saturates at twelve concurrent COPY streams.
const samples = points * stepsPerDay * 60;
const edgeTotals = 6700 * stepsPerDay * 60;
const deadline = 15 * 60;

function runSeconds(workers: number, shards: number) {
  const streams = Math.min(12, 2 * Math.max(1, Math.floor(workers / shards)));
  const compute = samples / (workers * workerRate);
  const write = samples / (shards * streams * 200000);
  const reduce = (samples / 12000000 + edgeTotals / 600000) / shards;
  return 45 + Math.max(compute, write) + reduce + 30;
}

function duration(seconds: number) {
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded}s`;
  return `${Math.floor(rounded / 60)}m ${String(rounded % 60).padStart(2, '0')}s`;
}

export function CapacityChart() {
  const [workers, setWorkers] = useState(54);
  const [shards, setShards] = useState(9);
  const normal = runSeconds(workers, shards);
  const fewerWorkers = Math.floor(workers * 0.9);
  const reduced = runSeconds(fewerWorkers, shards - 1);
  const scenarios = [
    { label: 'Full capacity', seconds: normal },
    { label: 'Fewer machines', seconds: reduced },
    { label: '15% slower rates', seconds: normal / 0.85 },
    { label: 'Both conditions', seconds: reduced / 0.85 },
  ];
  const margin = Math.round(deadline - reduced / 0.85);

  return (
    <figure className="diagram capacity-chart">
      <h4>Capacity model for the 60-date run</h4>
      <div className="figure-options capacity-presets">
        {[[40, 6], [54, 9]].map(([w, s]) => (
          <button
            type="button"
            key={w}
            aria-pressed={workers === w && shards === s}
            onClick={() => { setWorkers(w); setShards(s); }}
          >
            {w} workers · {s} shards
          </button>
        ))}
      </div>
      <div className="capacity-controls">
        <label>
          <span>Workers <strong>{workers}</strong></span>
          <input type="range" min="36" max="72" value={workers} onChange={event => setWorkers(Number(event.target.value))} />
        </label>
        <label>
          <span>Data shards <strong>{shards}</strong></span>
          <input type="range" min="4" max="20" value={shards} onChange={event => setShards(Number(event.target.value))} />
        </label>
      </div>
      <div className="chart-row chart-axis" aria-hidden="true">
        <div className="chart-track"><span>15 min target</span></div>
      </div>
      {scenarios.map(({ label, seconds }) => (
        <div className="chart-row" key={label}>
          <span>{label}</span>
          <div className="chart-track">
            <div className={seconds > deadline ? 'chart-bar late' : 'chart-bar'} style={{ width: `${seconds / (2 * deadline) * 100}%` }} />
          </div>
          <strong>{duration(seconds)}</strong>
        </div>
      ))}
      <output aria-live="polite">
        With both conditions, the run finishes {margin === 0 ? 'at' :
          `${duration(Math.abs(margin))} ${margin < 0 ? 'over' : 'under'}`} the target.
      </output>
      <figcaption>
        Losing one shard and 10% of the workers leaves {fewerWorkers} workers and {shards - 1} shards.
        The 15% slowdown applies to every stage.
      </figcaption>
    </figure>
  );
}

export function ClusterDiagram() {
  return (
    <figure className="diagram">
      <h4>How a task moves through the cluster</h4>
      <div className="cluster-flow" aria-hidden="true">
        <div className="cluster-group">
          <ListChecks size={54} strokeWidth={1.5} />
          <strong>1 coordinator</strong>
        </div>
        <div className="cluster-connection">Task leases<ArrowLeftRight />Heartbeats</div>
        <div className="cluster-group">
          <div className="worker-pool">
            {Array.from({ length: 54 }, (_, i) => <span key={i} />)}
          </div>
          <strong>54 workers</strong>
        </div>
        <div className="cluster-connection">Binary COPY<ArrowRight /></div>
        <div className="cluster-group">
          <div className="data-shards">
            {Array.from({ length: 9 }, (_, i) => <Database key={i} size={20} />)}
          </div>
          <strong>9 data shards</strong>
        </div>
      </div>
      <figcaption>
        The coordinator handles leases and heartbeats. Each of the 54 workers sends
        observations straight to the shard that owns its section.
      </figcaption>
    </figure>
  );
}

export function CpuTimeline() {
  const [limited, setLimited] = useState(true);

  return (
    <figure className="diagram cpu-timeline">
      <h4>Why one pause delays the whole batch</h4>
      <div className="figure-options">
        <button type="button" aria-pressed={limited} onClick={() => setLimited(true)}>Tight CPU limit</button>
        <button type="button" aria-pressed={!limited} onClick={() => setLimited(false)}>With headroom</button>
      </div>
      <div className="cpu-lanes" data-limited={limited} aria-hidden="true">
        <span>Ray jobs</span>
        <div className="cpu-lane">
          <span className="cpu-work">Cast rays</span>
          <span className="cpu-pause">{limited && 'Paused'}</span>
          <span className="cpu-finish" />
        </div>
        <span>Main thread</span>
        <div className="cpu-lane">
          <span className="cpu-wait">Wait for all rays</span>
          <span className="cpu-read">Read hits</span>
        </div>
      </div>
      <figcaption aria-live="polite">
        {limited
          ? 'Once the container spends its CPU budget, Linux pauses its threads until the budget resets. The main thread still needs the last few rays.'
          : 'With enough CPU time for the burst, the same rays finish in one go. The main thread can read the hits sooner.'}
      </figcaption>
    </figure>
  );
}

const phases = [
  { label: 'Startup', seconds: 45 },
  { label: 'Raycasting and writes', seconds: 494 },
  { label: 'Aggregation and indexing', seconds: 130 },
];

export function RunTimeline() {
  return (
    <figure className="diagram run-timeline">
      <h4>Where the 11 minutes and 9 seconds went</h4>
      <div className="time-strip" aria-hidden="true">
        {phases.map(({ label, seconds }) => (
          <span key={label} style={{ flex: seconds }} />
        ))}
      </div>
      <ul>
        {phases.map(({ label, seconds }) => (
          <li key={label}>
            <span>{label}</span>
            <strong>{duration(seconds)}</strong>
          </li>
        ))}
      </ul>
      <figcaption>
        All 6m 05s of database writes overlapped with the 8m 14s of raycasting.
      </figcaption>
    </figure>
  );
}
