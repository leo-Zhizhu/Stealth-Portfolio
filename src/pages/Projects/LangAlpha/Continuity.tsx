import { useState } from 'react';
import {
  Activity, BookMarked, CheckCheck, CircleX, Database, FileText,
  FlaskConical, History, ListFilter, Monitor, Radio, Server, Timer,
} from 'lucide-react';
import { Chip, Module, Plate, Scene, Switch, Target, Trace, Wire } from './Trace';
import type { Study } from './study';

export function Memory({ sample }: { sample: Study }) {
  const { threshold, result, fills, matches } = sample;
  const rate = Math.round(100 * fills / matches);
  const [archived, setArchived] = useState(0);
  const readable = archived === 0;
  return (
    <Trace name="Thread memory" controls={
      <Switch label="Transcript" options={['Saved', 'Unavailable']} value={archived} onChange={setArchived} step={2} />
    } steps={[
      {
        name: 'Freeze',
        title: 'Give the model a starting point',
        detail: `At the start of this thread, the agent reads the workspace notes and your preference for counts. It puts that snapshot, baseline A, at the front of the model’s input. Later calls can reuse the same opening text as the ${threshold}% study grows.`,
        output: 'Baseline A\nReport as counts',
      },
      {
        name: 'Append',
        title: 'Record what changed since the snapshot',
        detail: 'You ask for percentages too. LangAlpha adds a short update after the earlier messages. The model sees both the original preference and the newer request. Look at the History layer to see the change while baseline A stays the same.',
        output: 'Baseline A + 1 update\nAdd percentages',
      },
      {
        name: 'Offload',
        title: readable ? 'Keep a way back to the original code' : 'Keep the full tool input in view',
        detail: readable
          ? 'A tool request might contain the entire Python script. After a long pause, LangAlpha can replace that text in the model’s input with a pointer to the saved conversation. The agent can still open the transcript to check the exact comparison it used.'
          : 'The agent can’t read the saved transcript. Replacing the script with a link would leave it unable to check how it counted a fill. LangAlpha keeps the full tool input in the conversation, even though that leaves less room for new work.',
        output: readable ? 'Saved transcript\nUse a pointer' : 'No transcript\nFull arguments kept',
      },
      {
        name: 'Compact',
        title: 'Carry the updated rule into a shorter history',
        detail: `When space runs low, a summary takes the place of older exchanges. Here the new snapshot, baseline B, includes both reporting preferences. The next call can give the count and the percentage by dividing the number of fills (${fills}) by the number of qualifying gaps (${matches}).`,
        output: `Baseline B · ${rate}%\n${result}`,
      },
    ]}>
      {({ index }) => {
        const compact = index === 3;
        const short = index >= 2 && readable;
        const layers = [
          { icon: BookMarked, name: 'Baseline', value: compact ? 'B / counts + %' : 'A / counts', tag: compact ? 'B' : 'A' },
          { icon: History, name: 'History', value: compact ? 'AMD summary' : index ? '+ Show percentages' : 'Report as counts', tag: compact ? 'Summary' : 'History' },
          { icon: Database, name: 'Tool call', value: short ? 'Transcript link' : 'Full arguments', tag: short ? 'Pointer' : 'Python' },
          { icon: FileText, name: 'Next call', value: compact ? `${fills} / ${matches} · ${rate}%` : `AMD / ≥ ${threshold}% drop`, tag: 'Prompt' },
        ];
        return (
          <Scene height={438} label="Select one of four layers to see what survives between calls">
            <path className="la-guide" d="M67 102 V340 M365 102 V340 M216 23 V395" />
            {layers.map(({ icon, name, value, tag }, i) => (
              <Target key={name} step={i} x={216} y={323 - i * 80} label={name}>
                <Plate size={149} depth={25} ink={i === 0} face={tag} badge={`0${i + 1}`}>
                  <g transform="translate(0 17)"><Chip icon={icon} size={50} /></g>
                </Plate>
                <path className="la-guide" d="M155 0 H185 L214 -16 H248" />
                <circle cx={248} cy={-16} r={3.5} fill="var(--la-accent)" />
                <g transform="translate(267 -13)">
                  <text className="la-node-label" style={{ textAnchor: 'start' }}>{name}</text>
                  <text className="la-note" y={23}>{value}</text>
                </g>
              </Target>
            ))}
          </Scene>
        );
      }}
    </Trace>
  );
}

export function Interface({ result }: { result: string }) {
  const [mode, setMode] = useState(0);
  const stale = mode === 1;
  const chunks = result.split(' ');
  const [batch, setBatch] = useState(chunks.length);
  const received = stale ? 0 : batch;
  const count = `${received} chunk${received === 1 ? '' : 's'}`;
  const reply = chunks.slice(0, received).join(' ');
  return (
    <Trace name="Stream replay" controls={
      <Switch label="On refresh" options={['Separate cursors', 'Reuse history ID']} value={mode} onChange={next => { setMode(next); setBatch(chunks.length); }} step={1} />
    } steps={[
      {
        name: 'Replay',
        title: 'Put the earlier conversation back on screen',
        detail: 'After a refresh the browser asks the server to replay saved messages. History event 901 tells the browser how far it got through that recording. It says nothing about which words of the current answer the browser has received.',
        output: 'History ID 901\nLive ID unset',
      },
      {
        name: 'Connect',
        title: stale ? 'Ask for an event the run never sends' : 'Listen from the first live event',
        detail: stale
          ? 'The browser sends 901 as the last live event it saw. The server follows that instruction and skips events 1 through 5. The connection can stay open with an empty reply because the browser asked to start beyond the end.'
          : 'The browser opens the live connection without a starting number. It accepts event 1 and begins tracking this run separately. If the connection drops after event 3, the browser can use that number to ask for events 4 and 5.',
        output: stale ? 'After 901\n0 events available' : 'Start at event 1\n5 events available',
      },
      {
        name: 'Batch',
        title: stale ? 'The queue has no words to combine' : 'Collect words until the next screen refresh',
        detail: stale
          ? 'The five pieces show the answer the agent produced. None reached the queue, so the browser has nothing to draw. Switching to separate cursors lets the browser retrieve the missing words without running the price study again.'
          : `Each numbered piece represents one small message from the server. Select the last piece to arrive before the next frame. The queue now holds “${reply}” in order, ready to apply in one update.`,
        output: stale ? '0 chunks queued' : `${count} queued\n1 frame pending`,
      },
      {
        name: 'Paint',
        title: stale ? 'The reply stays blank' : 'Draw the words that arrived together',
        detail: stale
          ? 'The browser finished drawing the old conversation, so it looks as if the agent has stopped. In this case the missing answer is a delivery problem. The fix belongs in the reconnect request, before any text reaches the screen.'
          : `React updates the active reply to “${reply}” and leaves earlier messages alone. ${received < chunks.length ? 'The remaining words will appear in a later frame. Select the fifth chunk and paint again to finish the sentence.' : 'All five pieces arrived before this frame, so the browser can display the whole answer at once.'}`,
        output: stale ? '0 updates\nMissing reply' : `1 state update\n${count} rendered`,
      },
    ]}>
      {({ index, select }) => (
        <>
          <Scene label="History and a live run enter the client through independent cursors" height={305}>
            <Wire step={0} d="M99 87 L173 128 L212 107 L314 163" />
            <Wire step={1} d="M99 213 L178 170 L219 193 L313 141" />
            {stale ? (
              <g transform="translate(409 95)">
                <circle r="15" fill="var(--la-tint)" stroke="var(--la-accent)" />
                <path d="M-6 -6 L6 6 M-6 6 L6 -6" fill="none" strokeWidth="2.5" stroke="var(--la-hot)" />
              </g>
            ) : <Wire step={2} d="M308 151 L409 95 L511 151" />}
            {!stale && <Wire step={3} d="M509 151 L598 200 L706 141" />}
            <Module x={99} y={79} step={0} icon={History} label="History" face="901" above size={58} />
            <Module x={99} y={204} step={1} icon={Radio} label="Live run" face="1 — 5" size={58} />
            <Module x={308} y={133} step={1} icon={ListFilter} label="Cursor" face={stale ? '901' : 'Live'} ink size={65} />
            <Module x={509} y={127} step={2} icon={Server} label="Queue" layers={index === 2 ? Math.ceil(received / 2) || 1 : 1} face={index === 2 ? String(received) : '0'} size={65} />
            <Module x={700} y={133} step={3} icon={Monitor} label="Browser" size={69} />
          </Scene>
          <div className="la-stream">
            <div role="group" aria-label="Live text chunks">
              {chunks.map((word, i) => (
                <button type="button" key={i} disabled={stale}
                  aria-label={`Batch through chunk ${i + 1}, ${word}`}
                  aria-pressed={index >= 2 && received === i + 1}
                  data-sent={index >= 2 && i < received} style={{ animationDelay: `${i * 100}ms` }}
                  onClick={() => { setBatch(i + 1); select(2); }}>
                  <small>#{i + 1}</small>{word}
                </button>
              ))}
            </div>
            <button type="button" className="la-message" onClick={() => select(3)}>
              <span>Reply</span>
              {index === 3 && !stale ? reply : index >= 1 && stale ? 'Waiting for event 902…' : 'Waiting for a frame…'}
            </button>
          </div>
        </>
      )}
    </Trace>
  );
}

export function Monitoring() {
  const [scenario, setScenario] = useState(0);
  const error = scenario === 1;
  const duration = error ? 840 : 320;
  const status = error ? 'error' : 'completed';
  return (
    <Trace name="Turn telemetry" controls={
      <Switch label="Test case" options={['Complete', 'Raise error']} value={scenario} onChange={setScenario} step={2} />
    } steps={[
      {
        name: 'Fixture',
        title: 'Give the test a predictable ending',
        detail: 'A test fixture replaces the unpredictable part of a run with a choice. The work either finishes normally or raises an error. The test captures the measurements in memory using OpenTelemetry, the same instrumentation the server uses for real requests.',
        output: error ? 'Raise RuntimeError' : 'Return normally',
      },
      {
        name: 'Enter',
        title: 'Start a timer and count the active turn',
        detail: 'The request is now in flight, meaning the server has started work and has yet to finish. The active count rises to one. The server also starts a trace, a record of the operations that belong to this particular request.',
        output: 'In flight +1\nTimer started',
      },
      {
        name: 'Exit',
        title: error ? 'Record the time spent before the failure' : 'Record the completed request',
        detail: error
          ? 'The work throws an exception. Python still runs the cleanup code in a finally block. It records the error and elapsed time, counts one finished attempt and brings the active count back to zero. The failure remains visible in the timing data.'
          : 'The work returns normally. The cleanup code records the elapsed time and marks the outcome as completed. One request has finished and no request is still running. Compare those two counters with the error case.',
        output: `${status}\n${duration} ms sample`,
      },
      {
        name: 'Observe',
        title: 'Check the totals, then investigate one request',
        detail: 'Across many requests, counts by status reveal whether failures are increasing. Timing measurements show where people wait. An engineer can then inspect one trace for details without creating a separate set of metrics for every conversation.',
        output: '1 duration sample\n0 still running',
      },
    ]}>
      {({ index, select }) => (
        <>
          <Scene height={314} label="A test fixture exercises the turn wrapper that produces operational metrics and traces">
            <Wire step={1} d="M95 144 L185 193 L293 134" />
            <Wire step={2} d="M294 138 L395 82 L499 139" />
            <Wire step={3} d="M490 136 L605 73 L704 127 M490 136 L604 199 L701 146" />
            <Module x={94} y={134} step={0} label="Test" icon={FlaskConical} size={66} />
            <Module x={296} y={123} step={1} label="Turn" icon={Timer} layers={2} size={75} ink />
            <Module x={497} y={132} step={2} label={error ? 'Exception' : 'Success'} icon={error ? CircleX : CheckCheck} size={68} />
            <Module x={694} y={102} step={3} label="Telemetry" icon={Activity} layers={3} size={72} face="OTel" />
          </Scene>
          <div className="la-metrics" aria-label="Simulated test readings">
            {[
              ['In flight', index === 1 ? '1' : '0', 1],
              ['Turns', index >= 2 ? '1' : '0', 2],
              ['Duration', index >= 2 ? `${duration} ms` : '—', 2],
              ['Status', index >= 2 ? status : index === 1 ? 'running' : 'ready', 3],
            ].map(([label, value, step]) => (
              <button type="button" key={label} onClick={() => select(Number(step))}><span>{label}</span>{value}</button>
            ))}
          </div>
        </>
      )}
    </Trace>
  );
}
