import { useState } from 'react';
import { ClipboardCheck, CloudCog, Database, RadioTower, Trash2 } from 'lucide-react';
import { Module, Scene, Switch, Trace, Wire } from '../LangAlpha/Trace';

const cases = [
  {
    name: 'Duplicate', input: 'Same release twice', result: '1 receipt',
    send: 'The sender delivers a signed event and repeats it. The second message can wake a worker, but it must point to the same job.',
    grade: 'The receiver must get exactly one on-time forecast. I compare the received bytes with the saved payload, then look for any second delivery after stopping the workers.',
  },
  {
    name: 'Bad signature', input: 'Invalid signature', result: '0 model calls',
    send: 'The sender changes the signature on an otherwise ordinary notification. The gateway must reject it before running the model.',
    grade: 'Silence alone could mean the worker crashed. A pass requires the expected rejection reason, zero model attempts and zero predictions.',
  },
  {
    name: 'Upgrade', input: '1 sent · 2 delayed', result: '1 old + 2 new',
    send: 'One forecast finishes. Two scheduled times pass while the releases are still pending. The rehearsal upgrades the running copy before those two releases arrive.',
    grade: 'The completed forecast must keep its original version. The two overdue announcements should use the new version when they arrive. I check all three receipts and the preserved input history.',
  },
];

export function Rehearsal() {
  const [scenario, setScenario] = useState(0);
  const sample = cases[scenario];
  return (
    <Trace name="Cloud rehearsal" controls={
      <Switch label="Test case" options={cases.map(test => test.name)} value={scenario} onChange={setScenario} step={2} />
    } steps={[
      {
        name: 'Copy', title: 'Start with the version actually running',
        detail: 'The runner checks the deployed code, model settings, database version and worker limits. It starts a disposable copy and waits for both live stacks to be quiet before using shared model capacity.',
        output: 'L3 · Full run\nL4 · Upgrade run',
      },
      {
        name: 'Isolate', title: 'Give the copy its own storage',
        detail: 'Fresh PostgreSQL and Redis instances keep the test away from live records and connection pools. The rehearsal follows the real regional setup. A fresh database still lacks months of accumulated history.',
        output: 'Separate databases\nTest receiver only',
      },
      { name: 'Inject', title: sample.input, detail: sample.send, output: sample.name + ' case' },
      { name: 'Verify', title: 'What would a pass look like?', detail: sample.grade, output: sample.result },
      {
        name: 'Clean up', title: 'Keep the evidence and delete the test stack',
        detail: 'The report keeps timings, costs, receipts and cleanup checks. A separate watchdog can shut down abandoned resources. If deletion is uncertain the runner blocks the next session until it can verify cleanup.',
        output: 'Stop workers\nVerify deletion',
      },
    ]}>
      {() => (
        <>
          <Scene height={326} label="A test publisher sends events to a disposable cloud stack with separate storage and a controlled receiver.">
            <path className="la-pcb" d="M191 165L393 18L608 165L393 309Z" />
            <Wire step={2} d="M92 156H239L397 68" />
            <Wire step={1} d="M397 68V218" />
            <Wire step={3} d="M397 68L562 156H704" />
            <Wire step={4} d="M397 222L559 267L704 156" />
            <Module step={0} x={397} y={70} ink layers={2} icon={CloudCog} label="Test copy" above size={57} />
            <Module step={1} x={397} y={223} icon={Database} label="Test data" size={57} />
            <Module step={2} x={92} y={156} icon={RadioTower} label="Sender" />
            <Module step={3} x={704} y={156} icon={ClipboardCheck} label="Check" above />
            <Module step={4} x={559} y={248} icon={Trash2} label="Delete" size={46} />
          </Scene>
          <div className="em-status">
            <span>Input <b>{sample.input}</b></span>
            <span>Expected <b>{sample.result}</b></span>
          </div>
        </>
      )}
    </Trace>
  );
}
