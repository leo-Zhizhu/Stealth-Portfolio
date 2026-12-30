import { useState } from 'react';
import { BrainCircuit, CalendarClock, Database, MailCheck, MailQuestion, RadioTower, Save } from 'lucide-react';
import { Module, Scene, Switch, Trace, Wire } from '../LangAlpha/Trace';

export function LiveStack() {
  const [fault, setFault] = useState(0);
  const retry = fault === 1;
  const uncertain = fault === 2;
  return (
    <Trace name="Live delivery" controls={
      <Switch label="Simulate a release" options={['Normal', 'Fetch fails', 'Reply lost']}
        value={fault} onChange={setFault} step={option => option === 2 ? 4 : 2} />
    } steps={[
      {
        name: 'Prepare', title: 'Choose a strategy before the rush',
        detail: 'Every five minutes the calendar poll checks for changes. Each event points to an exact version of the forecasting code. The gateway records which historical facts it can use and when they became available.',
        output: 'Calendar revision\nPlan + input versions',
      },
      {
        name: 'Receive', title: 'Save the notification before acknowledging it',
        detail: 'FastAPI checks the signature. An independent journal saves the original message and deadline even if PostgreSQL is briefly unreachable. A worker can import the same notification again without creating another job.',
        output: 'HTTP 200\nNotification stored',
      },
      {
        name: 'Collect', title: retry ? 'Read the disclosure again' : 'Seal the official release',
        detail: retry
          ? 'A temporary server error interrupted the download. With enough time left, the worker waits five seconds and tries again. A successful read saves the exact bytes for the next worker. The deadline stays fixed.'
          : 'The worker fetches the official call summary, saves the bytes and records the exact inputs for the forecast. PostgreSQL keeps this record even if the Redis cache disappears.',
        output: retry ? 'HTTP 503 → wait 5s\nGET succeeds' : 'Release saved\nInputs fixed',
      },
      {
        name: 'Predict', title: 'Run the earliest job that can still finish',
        detail: 'A worker claims a time-limited right to run the job. The strategy runs in a separate process with no credentials. The gateway controls model calls, enforces the budget and records each attempt.',
        output: 'One forecast per asset\nRange 0 to 1',
      },
      {
        name: 'Deliver', title: uncertain ? 'Keep an unconfirmed send visible' : 'Send exactly what the worker saved',
        detail: uncertain
          ? 'The prediction left the sender, but its reply disappeared. It may already have arrived. The dashboard flags the uncertainty for review and the worker leaves the frozen payload alone.'
          : 'One transaction saves a validated forecast and queues the exact message to send. A delivery worker posts it and checks the competition receipt. A restart can reuse the saved forecast.',
        output: uncertain ? 'Receipt unknown\nNo automatic resend' : 'HTTP 201\nReceipt confirmed',
      },
    ]}>
      {({ index }) => (
        <>
          <Scene height={342} label="A signed release and a prepared calendar meet at the gateway. An isolated model writes a forecast for delivery.">
            <Wire step={0} d="M101 79 L320 164" />
            <Wire step={1} d="M101 232 L320 156" />
            <Wire step={3} d="M325 149 L516 50" />
            <Wire step={4} d="M518 61 L590 101 V162 L482 220 L527 244" />
            <Wire step={4} d="M527 244 L698 151" />
            <Module step={0} x={101} y={79} icon={CalendarClock} label="Calendar" above />
            <Module step={1} x={101} y={232} icon={RadioTower} label="Webhook" />
            <Module step={2} x={320} y={149} icon={Database} label="Gateway" layers={3} size={81} ink face="SQL" />
            <Module step={3} x={518} y={61} icon={BrainCircuit} label="Model" layers={2} />
            <Module step={4} x={527} y={244} icon={Save} label="Outbox" />
            <Module step={4} x={698} y={151} icon={uncertain ? MailQuestion : MailCheck}
              label={uncertain ? 'Unknown' : 'Receipt'} above />
          </Scene>
          <div className="em-status">
            <span>Notification <b>{index > 0 ? 'Saved' : 'Waiting'}</b></span>
            <span>Forecast <b>{index > 3 ? 'Frozen' : index === 3 ? 'Running' : 'Pending'}</b></span>
            <span>Receipt <b>{index < 4 ? 'Pending' : uncertain ? 'Unknown' : 'Accepted'}</b></span>
          </div>
        </>
      )}
    </Trace>
  );
}
