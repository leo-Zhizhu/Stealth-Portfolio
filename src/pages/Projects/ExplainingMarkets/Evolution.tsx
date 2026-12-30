import { useState } from 'react';
import { Banknote, Factory, FileStack, GitMerge, NotebookPen, Scale, ScanSearch } from 'lucide-react';
import { Module, Scene, Switch, Trace, Wire } from '../LangAlpha/Trace';

export function AlphaGraph() {
  const [audit, setAudit] = useState(1);
  return (
    <Trace name="An experimental alpha" controls={
      <Switch label="Illustrative decision" options={['Readers agree', 'Disagree']} value={audit} onChange={setAudit} step={4} />
    } steps={[
      {
        name: 'Inputs', title: 'Give every reader the same starting point',
        detail: 'The company history, official preview and new facts are fixed. The original single-call reader still makes its own prediction, so we can compare it with the specialists and keep a fallback.',
        output: 'Original reader\nForecast 0.62',
      },
      {
        name: 'Outlook', title: 'Check the comparison period',
        detail: 'The expectations reader matches the new outlook to the year, currency and accounting basis in the preview. Comparing next year’s revenue with this year’s estimate would create a misleading surprise.',
        output: 'Same fiscal year\nOutlook below estimates',
      },
      {
        name: 'Quality', title: 'Ask where the profit came from',
        detail: 'One specialist checks whether operations improved. Another asks whether profit turned into cash. For example, selling a building can lift cash this quarter without telling us much about next year’s sales.',
        output: 'Operations · flat\nCash · one-time sale',
      },
      {
        name: 'Combine', title: 'Weigh the evidence together',
        detail: audit
          ? 'In this example the specialists give the one-time gain little weight. Their combined view is much weaker than the original reader’s forecast.'
          : 'In this version the combined view stays close to the original reader. The evidence is strong enough for the decision rule to skip a second review.',
        output: audit ? 'Combined 0.28\nOriginal 0.62' : 'Combined 0.60\nOriginal 0.62',
      },
      {
        name: 'Audit', title: audit ? 'Investigate a disagreement' : 'Skip a redundant call',
        detail: audit
          ? 'A rule requests a review of the conflicting evidence. A valid revision takes priority. If that fails, the graph can still use the combined view or the original forecast.'
          : 'Agreement and sufficient support let the graph return its combined view directly. Recording this skipped branch tells us exactly which work a change in the rule would affect.',
        output: audit ? 'Review → revision\nFinal 0.32' : 'Review skipped\nFinal 0.60',
      },
    ]}>
      {() => (
        <>
          <Scene height={430} label="The original reader and three specialist readers feed an optional review. Select any module for its role.">
            <Wire step={0} d="M90 217 L90 76 L175 30 H390 L709 212" />
            <Wire step={1} d="M90 217 L309 117 L511 222" />
            <Wire step={2} d="M90 217 H511" />
            <Wire step={2} d="M90 217 L309 341 L511 217" />
            <Wire step={4} d="M511 217 H709" />
            <Module step={0} x={90} y={217} icon={FileStack} label="Evidence" layers={2} />
            <Module step={0} x={90} y={76} icon={NotebookPen} label="Original" above size={54} />
            <Module step={1} x={309} y={105} size={54} icon={Scale} label="Outlook" />
            <Module step={2} x={309} y={217} size={54} icon={Factory} label="Operations" />
            <Module step={2} x={309} y={338} size={54} icon={Banknote} label="Cash" />
            <Module step={3} x={511} y={217} layers={3} icon={GitMerge} label="Combine" ink />
            <Module step={4} x={709} y={217} icon={ScanSearch} label={audit ? 'Audit' : 'Skip'} />
          </Scene>
          <div className="em-status">
            <span>Original <b>0.62</b></span>
            <span>Combined <b>{audit ? '0.28' : '0.60'}</b></span>
            <span>Final <b>{audit ? '0.32' : '0.60'}</b></span>
          </div>
        </>
      )}
    </Trace>
  );
}
