import { useState } from 'react';

// Synthetic, non-overlapping phase timings for comparing two traces with
// identical totals. Phase names mirror the session acquisition histogram.
const traces = [
  { path: 'cold_resume', times: [40, 20, 60, 100, 620] },
  { path: 'warm_sync', times: [40, 640, 60, 100, 0] },
];
const phases = [
  ['Resolve', 'The request names a workspace. The server looks up which computer owns it so the agent can return to the folder containing the AMD study. Both examples spend the same time on this lookup.'],
  ['Lock wait', 'A lock lets one operation at a time change shared session state. If another request holds it, this one has to wait its turn. The computer can already be running and still be unavailable to this request.'],
  ['Setup', 'Once the request has the lock, the server prepares a session for this workspace. The session is the connection the agent will use to send commands to the right computer.'],
  ['Sandbox ready', 'The server checks that the sandbox can accept commands. This stage takes 100 ms in both examples, so it doesn’t explain why the two requests spend their time differently.'],
  ['File restore', 'The server brings saved workspace files back onto the resumed computer. The agent needs those files to pick up the AMD study. Restoring them accounts for nearly three quarters of this wait.'],
];

export function SessionTiming() {
  const [row, setRow] = useState(0);
  const [phase, setPhase] = useState(4);
  const active = traces[row];
  return (
    <figure className="la-timing" aria-label="Compare sample session timings">
      <div className="la-timing-heading">
        <strong>Session acquisition</strong>
        <span>Simulated · ms</span>
      </div>
      {traces.map(({ path, times }, r) => {
        const total = times.reduce((sum, ms) => sum + ms, 0);
        const peak = times.indexOf(Math.max(...times));
        return (
          <div className="la-timing-row" key={path}>
            <button type="button" aria-pressed={r === row} onClick={() => { setRow(r); setPhase(peak); }}>
              {path}
            </button>
            <div className="la-timing-bar">
              {times.map((ms, i) => ms > 0 && (
                <button type="button" key={i} title={`${phases[i][0]} · ${ms} ms`}
                  aria-label={`${path}, ${phases[i][0]}, ${ms} milliseconds`}
                  aria-pressed={row === r && phase === i}
                  style={{ flexGrow: ms }} onClick={() => { setRow(r); setPhase(i); }}>
                  {i === peak ? phases[i][0] : ''}
                </button>
              ))}
            </div>
            <strong>{total} ms</strong>
          </div>
        );
      })}
      <div className="la-phase-list">
        {phases.map(([label], i) => (
          <button key={label} type="button" aria-pressed={i === phase} onClick={() => setPhase(i)}>
            {label}<strong>{active.times[i]} ms</strong>
          </button>
        ))}
      </div>
      <figcaption aria-live="polite">
        <strong>{phases[phase][0]} · {active.times[phase]} ms</strong>
        {active.times[phase] ? phases[phase][1] : 'The running computer still has the study files. This request skips the restore entirely. Select Lock wait to see why it still took 840 ms to get the session ready.'}
      </figcaption>
    </figure>
  );
}
