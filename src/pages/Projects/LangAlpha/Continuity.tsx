import { useState } from 'react';
import { BookMarked, Database, FileText, History } from 'lucide-react';
import { Chip, Plate, Scene, Switch, Target, Trace } from './Trace';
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
