import { useState } from 'react';
import { Activity, Camera, ScanLine, Timer } from 'lucide-react';
import { Module, Scene, Switch, Trace, Wire } from '../LangAlpha/Trace';

export function FirstPass() {
  const [event, setEvent] = useState(1);
  const crossing = event === 1;
  const signals = crossing ? [71, 48, 58, 90] : [69, 9, 7, 15];
  return (
    <Trace name="Pipeline v1" controls={
      <Switch label="Compare two clips" options={['Quiet row', 'Crossing']} value={event} onChange={setEvent} step={1} />
    } steps={[
      {
        name: 'Observe', title: 'Read a snapshot as it arrives',
        detail: 'Take the current map and the objects the camera model picked out. Keep the previous snapshot nearby. That gives the system a short memory without holding a whole video in working memory.',
        output: 'Current view\nPrevious view',
      },
      {
        name: 'Measure', title: 'Ask four different questions',
        detail: 'How much space looks occupied? How much of it belongs to objects of interest? How many objects did the image detector find? How much did the mix change since the last frame? The bars below the diagram show an illustrative response.',
        output: crossing ? 'Similar density\nNew object in view' : 'Similar density\nSteady view',
      },
      {
        name: 'Combine', title: 'Give a brief event a chance to count',
        detail: 'Summarize a short stretch using its strongest readings. A plain average can bury a crossing in a long sequence of trees. Movement helps distinguish an active moment from many nearly identical views of a parked object.',
        output: crossing ? 'Short peak\nHigh activity' : 'Steady baseline\nLow activity',
      },
      {
        name: 'Choose', title: crossing ? 'Bookmark the crossing' : 'Leave this stretch in rotation',
        detail: crossing ? 'In this example the peak earns a bookmark. The recorder keeps some time on either side so a reviewer can see how the person came into view.' : 'The trunks fill much of the map, but little changes. The recording can stay in temporary storage until the recorder needs the space.',
        output: crossing ? 'Keep for review' : 'No bookmark',
      },
    ]}>
      {({ select }) => (
        <>
          <Scene height={247} label="Camera and map observations feed four signals, a temporal summary and a decision to save a time interval">
            <Wire step={1} d="M89 125L258 65" />
            <Wire step={2} d="M303 65L484 157" />
            <Wire step={3} d="M510 157L684 64" />
            <Module x={95} y={125} step={0} icon={Camera} label="Observe" />
            <Module x={280} y={62} step={1} icon={ScanLine} layers={4} label="Signals" />
            <Module x={492} y={151} step={2} icon={Activity} ink label="Combine" />
            <Module x={693} y={74} step={3} icon={Timer} label={crossing ? 'Bookmark' : 'Rotate'} />
          </Scene>
          <div className="la-lanes">
            {['Fullness', 'Object mix', 'Detections', 'Change'].map((label, i) => (
              <button type="button" key={label} onClick={() => select(i === 3 ? 2 : 1)}>
                <span>{label}</span>
                <span className="la-track" data-wait={i === 3}><i style={{ width: signals[i] + '%' }} /></span>
                <span>{signals[i] > 75 ? 'High' : signals[i] < 25 ? 'Low' : 'Medium'}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Trace>
  );
}
