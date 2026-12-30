import { useState } from 'react';
import { Activity, Camera, CloudCheck, CloudOff, Database, HardDrive, ListOrdered, ScanLine, Timer } from 'lucide-react';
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

// A tiny bias-free example. The first route materializes Wf, the second
// evaluates the same cosine with Wᵀq and the norm induced by WᵀW.
function compare(feature: number[], phrase: number[]) {
  const [x, y] = feature;
  const [a, b, c] = phrase;
  const expanded = [x, y, x + y];
  const folded = [a + c, b + c];
  const fullScore = (a * x + b * y + c * expanded[2]) / (Math.hypot(...expanded) * Math.hypot(...phrase));
  const length = Math.sqrt(2 * x * x + 2 * y * y + 2 * x * y);
  const smallScore = (folded[0] * x + folded[1] * y) / (length * Math.hypot(...phrase));
  return { expanded, folded, fullScore, smallScore };
}

export function Query() {
  const [search, setSearch] = useState(0);
  const [cell, setCell] = useState(0);
  const q = search ? [0, 3, 1] : [3, 0, 1];
  const features = [[3, 0], [0, 3], [1, 1]];
  const f = features[cell];
  const { expanded, folded, fullScore, smallScore } = compare(f, q);
  const names = ['Leaves', 'Bark', 'Branch'];
  const format = (v: number[]) => `[${v.join(', ')}]`;
  const route = (labels: string[], values: string[], name: string, score: number) => (
    <div className="bev-route">
      <strong>{name}</strong>
      {values.map((v, i) => <span key={labels[i]}><small>{labels[i]}</small>{v}</span>)}
      <b><small>Score</small>{score.toFixed(3)}</b>
    </div>
  );
  return (
    <Trace name="Query cost" controls={<>
      <Switch label="Search for" options={['Canopy', 'Trunk']} value={search} onChange={setSearch} step={1} />
      <Switch label="Inspect one cell" options={names} value={cell} onChange={setCell} step={2} />
    </>} steps={[
      {
        name: 'Expand', title: 'First, try the long route',
        detail: 'In this toy example the projection copies the two numbers in a cell and appends their sum. That gives a vector as long as the phrase vector. Compare them by cosine similarity. Repeat for every occupied cell.',
        output: `Cell ${format(f)}\nExpanded ${format(expanded)}`,
      },
      {
        name: 'Prepare', title: 'Move the repeated work to the phrase',
        detail: 'The last entry of the longer vector was a sum. Distribute its multiplier over the first two entries instead. The phrase now has two weights. Compute them once and reuse them in every cell.',
        output: `Phrase ${format(q)}\nWeights ${format(folded)}`,
      },
      {
        name: 'Compare', title: 'Preserve the original length correction',
        detail: 'Multiply each short feature by its corresponding prepared weight and add. Divide by the original phrase length and the length that the expanded feature would have had. The latter can be calculated from the two short entries, once per cell.',
        output: `Full    ${fullScore.toFixed(3)}\nCompact ${smallScore.toFixed(3)}`,
      },
      {
        name: 'Rank', title: 'Sort cells by their similarity to the phrase',
        detail: 'Try the other query. The two routes still agree, but the strongest cell changes. A top score gives us a good place to start reviewing a recording. Even a scene without the requested object will have a highest score.',
        output: `Closest toy cell\n${names[search]}`,
      },
    ]}>
      {({ select }) => (
        <div className="bev-math">
          <div className="bev-equivalence">
            {route(['Cell', 'Expanded', 'Phrase'], [format(f), format(expanded), format(q)], 'Expand cell', fullScore)}
            {route(['Phrase', 'Weights', 'Cell'], [format(q), format(folded), format(f)], 'Fold query', smallScore)}
          </div>
          <div className="la-lanes">
            {features.map((feature, i) => {
              const score = compare(feature, q).smallScore;
              return <button key={names[i]} type="button" aria-pressed={i === cell} onClick={() => { setCell(i); select(3); }}>
                <span>{names[i]}</span>
                <span className="la-track"><i style={{ width: score * 100 + '%' }} /></span>
                <span>{score.toFixed(3)}</span>
              </button>;
            })}
          </div>
        </div>
      )}
    </Trace>
  );
}

export function Upload() {
  const [network, setNetwork] = useState(0);
  const offline = network === 1;
  return (
    <Trace name="Bag upload" controls={
      <Switch label="Connection" options={['Online', 'Offline']} value={network} onChange={setNetwork} step={3} />
    } steps={[
      {
        name: 'Record', title: 'Write the sensor stream continuously',
        detail: 'The recorder groups timestamped messages into files called bags. A, B, C and D below are consecutive bags. Each can finish writing independently of whether a network is available.',
        output: 'Producer\nRecorder → disk',
      },
      {
        name: 'Mark', title: 'Keep a time range and the reason for it',
        detail: 'The crossing starts in B and ends in C. A second bookmark for a change in the view also touches C. The bookmarks reference times, so neither has to copy the recording.',
        output: 'Crossing → B + C\nChange → C',
      },
      {
        name: 'Queue', title: 'Resolve both bookmarks to files',
        detail: 'The scheduler looks for overlapping files and puts each completed bag in the transfer queue once. C keeps both reasons. A higher-priority request can move a waiting file forward.',
        output: 'Queue\nB, C',
      },
      {
        name: 'Send', title: offline ? 'Keep the pending work on disk' : 'Wait for confirmation',
        detail: offline ? 'The connection drops. The uploader records that the transfers are pending and backs off. The recorder can keep writing. Switch to Online to see the queue drain.' : 'The upload worker takes one bag at a time. It records success only after the destination confirms receipt. Both bookmarks can use the same confirmation for C.',
        output: offline ? 'Waiting to retry\nB, C' : 'Confirmed\nB, C',
      },
      {
        name: 'Reclaim', title: 'Make room for the next row',
        detail: offline ? 'Under disk pressure, the recorder can reclaim older unrequested files first. If capacity runs out and a requested file is lost, the record must show a gap. A pending transfer is never proof of delivery.' : 'Once transfers are confirmed the local copies can age out. A small record of the requested interval, the files that covered it and their delivery status remains available for review.',
        output: offline ? 'Reclaim A first\nB, C still pending' : 'Local space reusable\nReceipt kept',
      },
    ]}>
      {({ index, select }) => (
        <>
          <Scene height={292} label="Recorder and time bookmarks join in a scheduler. The uploader reads from disk and waits for a cloud receipt.">
            <Wire step={0} d="M99 61L296 169" />
            <Wire step={1} d="M99 210L263 120H415L492 78" />
            <Wire step={2} d="M301 169L493 64" />
            {!offline && <Wire step={3} d="M506 70 L700 177" />}
            {offline && <path d="M505 70L580 111M628 137L702 178" className="la-guide" />}
            <Wire step={4} d="M486 103L354 176" />
            <Module x={98} y={58} step={0} icon={Database} label="Recorder" size={54} />
            <Module x={98} y={200} step={1} icon={Timer} label="Bookmarks" size={54} />
            <Module x={305} y={170} step={4} icon={HardDrive} layers={2} label="Disk" size={59} />
            <Module x={499} y={73} step={2} icon={ListOrdered} layers={2} label="Queue" ink />
            <Module x={700} y={179} step={3} icon={offline ? CloudOff : CloudCheck} label={offline ? 'Offline' : 'Upload'} />
          </Scene>
          <div className="bev-bags">
            <div className="bev-bookmarks">
              <button type="button" onClick={() => select(1)} aria-pressed={index >= 1}>Crossing</button>
              <button type="button" onClick={() => select(1)} aria-pressed={index >= 1}>Change</button>
            </div>
            {['A', 'B', 'C', 'D'].map((name, i) => {
              const needed = i === 1 || i === 2;
              let state = 'On disk';
              if (needed && index >= 1) state = index === 1 ? 'Marked' : index === 2 ? 'Queued' : offline ? 'Retry' : 'Sent';
              if (index === 4 && (i === 0 || (needed && !offline))) state = 'Reusable';
              return <button key={name} type="button" onClick={() => select(needed ? 2 : i === 0 ? 4 : 0)}
                data-mark={index > 0 && needed && state !== 'Reusable'}>
                <strong>Bag {name}</strong>{state}
              </button>;
            })}
          </div>
        </>
      )}
    </Trace>
  );
}
