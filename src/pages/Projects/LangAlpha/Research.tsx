import { useState } from 'react';
import {
  Activity, BookOpen, Bot, Boxes, Braces, ChartCandlestick, Database,
  FileChartLine, FileSearch, Folder, GitFork, HardDrive, PanelsTopLeft, Terminal,
} from 'lucide-react';
import { Chip, Module, Plate, Scene, Switch, Target, Trace, Wire } from './Trace';
import { sessions, type Study } from './study';

export function SystemMap({ sample }: { sample: Study }) {
  return (
    <Trace name="System map" steps={[
      {
        name: 'Agents',
        title: 'Turn the question into two assignments',
        detail: 'The lead agent decides what evidence would answer the question. It asks one analyst to collect AMD prices and another to check the trading calendar. Both can save their work in the AMD folder while the lead keeps track of the original question.',
        output: 'AMD / gap-study\n2 analyst tasks',
      },
      {
        name: 'Data',
        title: 'Match each opening price to the right close',
        detail: `The analysts pair each day with the previous trading day. Python checks all eight pairs, keeping the ${sample.matches} that opened at least ${sample.threshold}% lower. It saves those rows so you can inspect which days went into the answer.`,
        output: `8 sessions → ${sample.matches} gaps\ndata/gaps.csv`,
      },
      {
        name: 'Memory',
        title: 'Keep the rule that produced the count',
        detail: 'A file can tell you which days qualified. A note explains why. The agent records the opening drop you chose and that touching the previous close counts as a fill. Next week it can reuse that definition with fresh prices.',
        output: `Drop ≥ ${sample.threshold}%\nHigh ≥ prior close`,
      },
      {
        name: 'Interface',
        title: 'Show progress while the answer takes shape',
        detail: 'The server tells the browser when a tool finishes and sends the answer in small pieces. You can see that the data arrived before the agent finishes writing. The final sentence reports how many qualifying days recovered.',
        output: sample.result,
      },
      {
        name: 'Checks',
        title: 'Leave a record of what ran',
        detail: 'Monitoring starts when the request arrives. It records the time spent getting the workspace ready and whether the turn finished or failed. If the screen goes quiet, an engineer can check how far the server got.',
        output: '1 turn recorded\n0 still running',
      },
    ]}>
      {() => (
        <Scene height={394} label="A lead agent coordinates market data, memory and the browser while a trace covers the turn">
          <Wire step={1} d="M353 164 L237 100 L203 119 L110 68" />
          <Wire step={2} d="M445 164 L557 102 L587 119 L690 62" />
          <Wire step={3} d="M451 222 L568 286 L608 264 L684 306" />
          <Wire step={4} d="M364 230 L264 285 L208 254 L122 301" />
          <g transform="translate(400 179)">
            <g opacity=".16" transform="translate(0 87)"><Plate size={174} depth={23} face="Storage" /></g>
            <g opacity=".38" transform="translate(0 51)"><Plate size={183} depth={26} face="Workspace" badge="Files" /></g>
          </g>
          <g className="la-board">
            <Target x={400} y={179} step={0} label="Lead agent">
              <Plate size={190} depth={32} face="LangAlpha" badge="Agent runtime">
                <g className="la-pcb" transform="matrix(1 .55 -1 .55 0 0)">
                  <rect width="166" height="166" x="-83" y="-83" rx="3" />
                  {[-52, 0, 52].map(y => [-52, 0, 52].map(x => (
                    <rect key={`${x}-${y}`} width="46" height="46" rx="3" x={x - 23} y={y - 23} />
                  )))}
                </g>
              </Plate>
              <path d="M49 -100 L83 -119 H135" fill="none" stroke="var(--la-accent)" />
              <circle cx="49" cy="-100" r="3" fill="var(--la-accent)" />
              <text x="111" y="-131" className="la-node-label">Agents</text>
            </Target>
          </g>
          <g className="la-agent-chips">
            <Target x={400} y={81} step={0} label="Plan the study"><Chip icon={GitFork} layers={2} face="Plan" size={49} /></Target>
            <Target x={334} y={140} step={1} label="Compute on market data"><Chip icon={Terminal} face="Code" size={51} /></Target>
            <Target x={466} y={140} step={2} label="Read the workspace"><Chip icon={FileSearch} face="Read" size={51} /></Target>
            <Target x={400} y={186} step={0} label="Coordinate analysts"><Chip icon={Bot} size={60} ink /></Target>
          </g>
          <Module x={110} y={84} step={1} icon={ChartCandlestick} layers={2} label="Market data" above />
          <Module x={690} y={84} step={2} icon={Database} layers={3} label="Memory" above />
          <Module x={690} y={286} step={3} icon={PanelsTopLeft} label="Interface" />
          <Module x={110} y={286} step={4} icon={Activity} label="Monitoring" />
        </Scene>
      )}
    </Trace>
  );
}

export function Sandbox() {
  const [scope, setScope] = useState(0);
  const shared = scope === 1;
  return (
    <Trace name="Sandbox" controls={
      <Switch label="Update scope" options={['One folder', 'Whole computer']} value={scope} onChange={setScope} step={2} />
    } steps={[
      {
        name: 'Plan',
        title: 'Start planning while the tools update',
        detail: 'The server sends the question and workspace notes to the model. That is enough to decide which prices and dates to request. Meanwhile, the server copies the latest tool files onto the computer where the commands will run.',
        output: 'Lead planning\nTool update in progress',
      },
      {
        name: 'Dispatch',
        title: 'Let the analysts work independently',
        detail: 'The lead gives each analyst a task and a separate conversation. The price analyst can work out which fields to fetch while the calendar analyst checks holidays. They agree on dates as the way to match their results.',
        output: '2 conversations\n1 shared folder',
      },
      {
        name: 'Wait',
        title: shared ? 'Protect a package both studies use' : 'Pause commands in the AMD folder',
        detail: shared
          ? 'This update replaces a package that commands in both workspaces can import. The gate holds both sets of commands to prevent either study from reading an incomplete package. The agents can still plan.'
          : 'The server is changing files specific to AMD. The gate holds commands in that workspace. Macro uses a different folder, so its commands can run while the update finishes.',
        output: shared ? 'AMD     waiting\nMacro   waiting' : 'AMD     waiting\nMacro   ready',
      },
      {
        name: 'Run',
        title: 'Run the commands and share the file',
        detail: 'Once the updates finish, the gate releases the commands. The price analyst can now fetch the rows and write prices.csv. The other analyst can check dates against that same file without copying a table into either conversation.',
        output: 'data/prices.csv\n8 rows saved',
      },
    ]}>
      {({ index, select }) => (
        <>
          <Scene label="Two analysts share a sandbox after a sync gate clears" height={345}>
            <Wire step={1} d="M82 152 L179 99 L214 118 L278 83" />
            <Wire step={1} d="M82 152 L179 205 L214 186 L278 221" />
            <Wire step={2} d="M278 83 L334 114 L381 88 L489 148" />
            <Wire step={2} d="M278 221 L334 190 L381 216 L489 156" />
            <Wire step={3} d="M480 155 L569 204 L680 143" />
            <Module x={88} y={146} step={0} label="Lead" icon={GitFork} ink size={62} />
            <Module x={265} y={87} step={1} label="Prices" icon={Braces} above size={61} face="Data" />
            <Module x={265} y={238} step={1} label="Dates" icon={FileSearch} size={61} face="Review" />
            <Module x={478} y={132} step={2} label="Sync gate" layers={2} icon={Boxes} face="Host" size={72} />
            <Target step={3} label="Sandbox files" x={683} y={161}>
              <Plate size={99} depth={26} face="Sandbox" badge="AMD">
                <g transform="translate(0 -46)"><Chip icon={Folder} size={59} layers={2} /></g>
              </Plate>
              <text y={111} className="la-node-label">Files</text>
            </Target>
          </Scene>
          <div className="la-lanes" aria-label="Command availability during sync">
            {['AMD', 'Macro'].map((ws, i) => {
              const waits = index < 3 && (!i || shared);
              return (
                <button type="button" key={ws} onClick={() => select(waits ? 3 : 2)}>
                  <span>{ws}</span>
                  <span className="la-track" data-wait={waits}><i /></span>
                  <span>{waits ? 'Waiting' : 'Ready'}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </Trace>
  );
}

export function DataFlow({ sample, change }: { sample: Study; change: (n: number) => void }) {
  const [picked, setPicked] = useState(2);
  const current = sessions[picked];
  const { threshold, matches, result } = sample;
  const drop = 100 - current.open;
  const verdict = drop < threshold ? 'Excluded' : current.high >= 100 ? 'Filled' : 'Unfilled';
  const day = String(picked + 1).padStart(2, '0');
  const comparison = drop < threshold
    ? `The open of ${current.open} is only ${drop}% below 100. That misses the ${threshold}% cutoff, so we leave this day out of both counts. Its high of ${current.high} cannot change that decision.`
    : `The open of ${current.open} is ${drop}% below 100, enough to qualify. ` + (current.high >= 100
      ? `The high of ${current.high} ${current.high === 100 ? 'exactly matches' : 'exceeds'} the prior close. Add one to the gap count and one to the fill count.`
      : `The high of ${current.high} falls short of 100. Add one to the gap count and leave the fill count unchanged.`);
  return (
    <Trace name="Market data" steps={[
      {
        name: 'Discover',
        title: 'Find the tool that returns daily prices',
        detail: 'The agent sees a short list of tool servers. It opens the price_data instructions to learn how to request AMD prices over a date range. The generated Python module lets its script make that request from the sandbox.',
        output: 'Server · price_data\nSymbol · AMD',
      },
      {
        name: 'Normalize',
        title: 'Put the days on a common scale',
        detail: `The tool returns prices in date order. For this chart, divide each day’s open and high by the previous close, then multiply by 100. The same ${threshold}% cutoff now means an open of ${100 - threshold} or less on every bar.`,
        output: `Previous close = 100\nOpen ≤ ${100 - threshold}`,
      },
      {
        name: 'Compute',
        title: `Day ${day} · ${verdict}`,
        detail: comparison,
        output: `${matches} qualifying gaps\n${sample.fills} filled`,
      },
      {
        name: 'Report',
        title: 'Send the count back with a way to check it',
        detail: 'Python writes the qualifying rows to a file and returns the count and file path to the agent. LangAlpha separately records which provider answered and what the tool requested. A reader can trace the result back to its source without asking the model to repeat the calculation.',
        output: `${result}\ndata/gaps.csv`,
      },
    ]}>
      {({ select }) => (
        <>
          <Scene height={274} label="Tool discovery through normalized data to a Python calculation and a report">
            <Wire step={1} d="M94 94 L198 151 L224 137 L320 190" />
            <Wire step={2} d="M293 172 L404 111 L433 127 L527 75" />
            <Wire step={3} d="M497 81 L601 138 L630 122 L705 164" />
            <Module x={96} y={88} step={0} label="Tools" icon={BookOpen} above layers={2} />
            <Module x={295} y={141} step={1} label="Price bars" icon={HardDrive} face="OHLC" layers={2} />
            <Module x={508} y={82} step={2} label="Python" icon={Terminal} above size={73} ink layers={2} />
            <Module x={704} y={159} step={3} label="Result" icon={FileChartLine} />
          </Scene>
          <div className="la-data">
            <Switch label="Minimum drop" options={['2%', '3%', '4%', '5%']} value={threshold - 2}
              onChange={i => change(i + 2)} step={2} />
            <div className="la-key"><span>Open to high</span><span>Qualifying gap</span><span>Prior close</span></div>
            <div className="la-sessions" role="group" aria-label="Eight synthetic sessions, indexed to a prior close of 100">
              <div className="la-levels"><span>102</span><span>100</span><span>95</span></div>
              {sessions.map(({ open, high }, i) => (
                <button key={i} type="button" aria-pressed={picked === i}
                  aria-label={`Session ${i + 1}, open ${open}, high ${high}`}
                  data-match={open <= 100 - threshold}
                  onClick={() => { setPicked(i); select(2); }}>
                  <i style={{ top: `${(103 - high) * 10}%`, height: `${(high - open) * 10}%` }} />
                  <span>0{i + 1}</span>
                </button>
              ))}
            </div>
            <div className="la-reading" aria-live="polite">
              <span>Open <b>{current.open}</b> · High <b>{current.high}</b> · {verdict}</span>
              <strong>{result}</strong>
            </div>
          </div>
        </>
      )}
    </Trace>
  );
}
