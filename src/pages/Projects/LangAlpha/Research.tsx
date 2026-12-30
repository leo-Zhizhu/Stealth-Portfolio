import { Activity, Bot, ChartCandlestick, Database, FileSearch, GitFork, PanelsTopLeft, Terminal } from 'lucide-react';
import { Chip, Module, Plate, Scene, Target, Trace, Wire } from './Trace';
import { type Study } from './study';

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
