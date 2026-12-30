import { useState } from 'react';
import { Binary, Combine, Focus, Grid2X2, Network, TextCursorInput } from 'lucide-react';
import { Chip, Module, Plate, Scene, Switch, Target, Trace, Wire } from '../LangAlpha/Trace';

const accent = 'var(--la-accent)';
const ink = 'var(--la-text)';

// All the diagrams use a hand-drawn orchard. The picked tile follows the same
// tree through the feature maps, the depth ray and the top-down map.
function CameraFrame({ far = false, trunk = false }: { far?: boolean; trunk?: boolean }) {
  return (
    <g stroke="var(--la-edge)" strokeWidth="1.3" strokeLinejoin="round">
      <rect x="-81" y="-54" width="162" height="108" rx="4" fill="var(--la-surface)" />
      <path d="M-80 13H80V53H-80Z" fill="var(--la-left)" stroke="none" />
      <path d="M-62 53L-4 12H5L62 53" fill="var(--la-surface)" />
      {[-1, 1].map(side => [2, 1, 0].map(i => (
        <g key={side * (i + 1)} transform={`translate(${side * [54, 27, 12][i]} ${[32, 21, 15][i]}) scale(${[1, .55, .24][i]})`}>
          <path d="M-3 0V-37H3V0Z" fill="var(--la-muted)" />
          <path d="M-23 -31L-21 -56L-9 -73L6 -71L22 -58L24 -36L7 -24L-11 -23Z" fill="var(--la-right)" />
          <path d="M-14 -44L-6 -58L11 -64L21 -52L15 -35L1 -29Z" fill="var(--la-lid)" />
        </g>
      )))}
      {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${18 * i - 63} -54v108`} opacity=".26" />)}
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M-81 ${18 * i - 36}h162`} opacity=".26" />)}
      <rect x={far ? 18 : 45} y={trunk ? 12 : far ? -12 : -36} width={far ? 14 : 18} height={far ? 14 : 18}
        fill={accent} fillOpacity=".42" stroke={accent} strokeWidth="2.5" />
    </g>
  );
}

function FeatureGrid({ r, hot = 17 }: { r: number; hot?: number }) {
  const size = r / 7;
  return (
    <g transform="matrix(1 .55 -1 .55 0 0)">
      {Array.from({ length: 49 }, (_, i) => (
        <rect key={i} x={size * (i % 7 - 3.5)} y={size * (Math.floor(i / 7) - 3.5)}
          width={size - 1} height={size - 1} fill={i === hot ? accent : 'var(--la-mark)'}
          opacity={i === hot ? 1 : .07 + ((i * 17) % 13) / 52} />
      ))}
    </g>
  );
}

function TreeVolume({ hot = 'all' }: { hot?: 'all' | 'trunk' | 'canopy' }) {
  // Project the visible sides of each occupied cell in depth order.
  const cubes = [];
  for (let z = 0; z < 7; z++) {
    for (let row = -2; row <= 2; row++) {
      for (let col = -2; col <= 2; col++) {
        if (row * row + col * col > (z < 3 ? 0 : z === 6 ? 1 : z === 3 ? 2 : 4)) continue;
        const active = hot === 'all' ? row === 1 && col === 1 && z === 5 : hot === 'canopy' ? z >= 3 : z < 3;
        cubes.push(
          <g key={`${row} ${col} ${z}`} transform={`translate(${(col - row) * 12} ${(row + col) * 6.6 - z * 13})`}
            fill={active ? accent : 'var(--la-lid)'} stroke={active ? 'var(--la-hot)' : 'var(--la-edge)'} strokeWidth=".85">
            <path d="M-12 0L0 -6.6L12 0V13L0 19.6L-12 13Z" />
            <path d="M-12 0L0 6.6L12 0V13L0 19.6L-12 13Z" fill={ink} fillOpacity=".12" />
            <path d="M0 6.6L12 0V13L0 19.6Z" fill={ink} fillOpacity=".15" />
          </g>
        );
      }
    }
  }
  return <g transform="translate(0 -19)">{cubes}</g>;
}

export function Backbone() {
  const [distance, setDistance] = useState(0);
  const far = distance === 1;
  const weights = far ? [.05, .1, .22, .96, .44] : [.18, .95, .51, .17, .06];
  return (
    <Trace name="BEV backbone" controls={
      <Switch label="Follow a camera patch" options={['Near tree', 'Far tree']} value={distance} onChange={setDistance} step={2} />
    } steps={[
      {
        name: 'Camera', title: 'Start in the camera’s coordinates',
        detail: 'The orange square picks out a few leaves. Its position tells us which way to look from the camera. Several trees at different distances could put leaves in that same square.',
        output: 'Input\nCamera images',
      },
      {
        name: 'Encode', title: 'Turn pixels into visual clues',
        detail: 'A convolution slides a small filter over the image. Early filters pick up edges and color. Later layers combine them into patterns like foliage. Combining fine and coarse maps preserves detail while adding context.',
        output: '2D convolutions\nMulti-scale features',
      },
      {
        name: 'Lift', title: 'Spread the evidence along a ray',
        detail: `A depth layer assigns a weight to each possible distance. Multiply the patch features by each weight. The ${far ? 'farther' : 'nearer'} slice now carries the strongest signal, but the adjacent slices still get a share.`,
        output: 'Depth distribution\n× patch features',
      },
      {
        name: 'Splat', title: 'Put all the views on one grid',
        detail: 'Camera calibration tells us where the lens sits and which way it points. It lets us place each weighted sample in robot coordinates. Add together the samples that land in the same cell. This pooling operation is called splatting.',
        output: far ? 'Distant evidence\nBack of the grid' : 'Nearby evidence\nFront of the grid',
      },
      {
        name: 'Decode', title: 'Read the row as a whole',
        detail: 'A second set of convolutions looks across neighboring ground cells. Downsampling gives each feature a wider view of the row. Upsampling and skip connections bring back fine details from the original map.',
        output: 'BEV encoder + decoder\nTop-down features',
      },
      {
        name: 'Height', title: 'Give each square a vertical stack',
        detail: 'A learned layer predicts features for different heights at each ground location. Reshaping those channels creates a volume. A trunk and branches can now occupy different cells above the same square.',
        output: 'Height slices\n→ 3D feature grid',
      },
    ]}>
      {() => (
        <Scene height={438} label="From a selected camera patch through an image encoder, depth slices and top-down pooling to a stack of tree voxels">
          <Wire step={1} d="M187 111 H250 L313 76" />
          <Wire step={2} d="M395 90 H471" />
          <Wire step={3} d="M699 108 V217 L662 237 V299" />
          <Wire step={4} d="M609 313 H514 L445 275" />
          <Wire step={5} d="M317 303 L262 333 H121" />
          <Target step={0} x={106} y={108} label="Camera views">
            <CameraFrame far={far} />
            <text className="la-node-label" y="86">Camera</text>
          </Target>
          <Target step={1} x={331} y={76} label="Image encoder">
            {[50, 25, 0].map(y => <g key={y} transform={`translate(0 ${y})`}>
              <Plate size={78} depth={8}><FeatureGrid r={60} hot={far ? 12 : 19} /></Plate>
            </g>)}
            <text className="la-node-label" y="125">2D encoder</text>
          </Target>
          <Target step={2} x={463} y={106} label="Depth distribution">
            <path d="M0 0L260 -78V78Z" fill={accent} fillOpacity=".05" stroke="var(--la-muted)" strokeDasharray="3 4" />
            {weights.map((weight, i) => {
              const h = 16 + 12 * i;
              return <g key={i} transform={`translate(${48 + 48 * i} 0) skewY(-24)`}>
                <rect x={-h / 3} y={-h} width={h * .66} height={h * 2} stroke={weight > .9 ? accent : 'var(--la-muted)'}
                  fill={accent} fillOpacity={weight} strokeWidth="1.3" />
                <path d={`M0 -${h}v${2 * h}M-${h / 3} 0h${h * .66}`} className="la-guide" />
              </g>;
            })}
            <circle r="5" fill={accent} />
            <text className="la-node-label" x="142" y="96">Depth slices</text>
          </Target>
          <Target step={3} x={665} y={295} label="Pool samples into the grid">
            <Plate size={104} face="Pool"><FeatureGrid r={86} hot={far ? 12 : 33} /></Plate>
            <text className="la-node-label" y="110">Splat</text>
          </Target>
          <Target step={4} x={389} y={273} label="Top-down decoder">
            {[48, 24, 0].map(y => <g key={y} transform={`translate(0 ${y})`}>
              <Plate size={90} depth={12} ink={y === 0}><FeatureGrid r={72} hot={far ? 12 : 33} /></Plate>
            </g>)}
            <text className="la-node-label" y="132">BEV decoder</text>
          </Target>
          <Target step={5} x={118} y={324} label="Resolve height">
            <Plate size={71} depth={12} /><TreeVolume />
            <text className="la-node-label" y="81">Voxels</text>
          </Target>
        </Scene>
      )}
    </Trace>
  );
}

function Vector({ x, y, seed }: { x: number; y: number; seed: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-54" width="108" y="-13" height="26" fill="var(--la-paper)" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 9 - 54} y="-13" width="7" height="26"
        fill={i % 4 === seed ? accent : ink} opacity={.25 + ((i * 7 + seed) % 9) / 12} />)}
    </g>
  );
}

export function Teacher() {
  const [target, setTarget] = useState(0);
  const trunk = target === 1;
  const word = trunk ? 'trunk' : 'canopy';
  return (
    <Trace name="TIPSv2" controls={<Switch label="Image patch and phrase" options={['Canopy', 'Trunk']}
      value={target} onChange={setTarget} step={4} />} steps={[
      {
        name: 'Patches', title: 'Cut the image into tiles',
        detail: 'The vision transformer turns each tile into a list of numbers called a token. A position embedding tells it where the tile came from. Special summary tokens travel alongside the image tiles.',
        output: 'Image patches\n+ position + summary',
      },
      {
        name: 'Vision', title: 'Let tiles borrow context',
        detail: 'Each attention layer learns which other tokens matter to a tile. A feed-forward layer then updates that tile individually. Both operations add their changes to the incoming features, so earlier clues can survive many blocks.',
        output: 'Vision transformer\nRepeated blocks',
      },
      {
        name: 'Readout', title: 'Keep local and global clues separate',
        detail: 'Read the last attention layer’s projected values at the patch positions for a spatial feature map. The summary tokens give a separate description of the view as a whole. Only the patch map tells us where to look.',
        output: 'Patch grid\nImage summary',
      },
      {
        name: 'Text', title: 'Encode a short phrase separately',
        detail: `The text encoder splits “tree ${word}” into tokens, adds positions and applies its own transformer blocks. It normalizes the output and averages over the non-padding tokens to give one vector for the phrase.`,
        output: `“tree ${word}”\n→ text vector`,
      },
      {
        name: 'Match', title: 'Compare two directions',
        detail: 'After scaling each vector to unit length, their dot product measures the angle between them. Similar directions give a high score. The highlighted tile and the phrase are an illustrative match. The arrows show the idea in two dimensions.',
        output: 'Cosine similarity\nOne score per patch',
      },
    ]}>
      {({ index }) => (
        <>
          <Scene height={405} label="Separate vision and text transformers produce local image features, a scene summary and a phrase vector">
            <Wire step={1} d="M187 113H238L290 84" />
            <Wire step={2} d="M358 94 L428 56 H510 M358 95L436 138 H510" />
            <Wire step={3} d="M186 291H244L291 265 M367 278 L434 315 H509" />
            <Wire step={4} d="M564 138H605L675 194 M563 315H603L676 250" />
            <Target step={0} x={103} y={109} label="Patch tokens">
              <CameraFrame trunk={trunk} />
              <text className="la-node-label" y="85">Patch tokens</text>
            </Target>
            <Module step={1} x={310} y={80} layers={3} size={71} label="Image tower" icon={Grid2X2} face="ViT" ink />
            <Target x={512} y={56} step={2} label="Image readouts">
              <Vector x={0} y={0} seed={1} />
              <Vector x={0} y={82} seed={trunk ? 3 : 2} />
              <text className="la-node-label" y="-24">Scene</text>
              <text className="la-node-label" y="122">Patch</text>
            </Target>
            <Target step={3} x={105} y={297} label="Phrase tokens">
              <rect x="-83" y="-28" width="166" height="56" rx="5" fill="var(--la-surface)" stroke="var(--la-edge)" />
              <text className="la-node-label" y="6">tree {word}</text>
              <text className="la-note" x="-80" y="63">Text tokens</text>
            </Target>
            <Module step={3} x={310} y={269} layers={3} size={71} label="Text tower" icon={TextCursorInput} face="Text" />
            <Target step={3} x={512} y={315} label="Pooled text feature">
              <Vector x={0} y={0} seed={trunk ? 3 : 2} />
              <text className="la-node-label" y="46">Phrase</text>
            </Target>
            <Target x={684} y={222} step={4} label="Compare patch and phrase">
              <circle r="81" fill="var(--la-surface)" stroke="var(--la-muted)" strokeDasharray="3 5" />
              <path className="la-guide" d="M-81 0H81 M0 -81V81" />
              <g transform={`rotate(${trunk ? 78 : 0})`} strokeWidth="3" fill="none">
                <path d="M0 0L44 -65M30 -61L44 -65L45 -51" stroke={ink} />
                <path d="M0 0L62 -48M48 -49L62 -48L59 -35" stroke={accent} />
              </g>
              <circle r="4" fill={ink} />
              <text className="la-node-label" y="115">Compare</text>
            </Target>
          </Scene>
          <div className="bev-block" aria-label="Layer sequence in one transformer block">
            <strong>{index === 3 ? 'Text' : 'Vision'} block</strong>
            <span>Layer norm</span><span>Self-attention</span><b>+ input</b>
            <span>Layer norm</span><span>Feed-forward</span><b>+ input</b>
          </div>
        </>
      )}
    </Trace>
  );
}

export function Heads() {
  const [selection, setSelection] = useState(0);
  const trunk = selection === 1;
  const word = trunk ? 'trunk' : 'canopy';
  return (
    <Trace name="Task heads" controls={<Switch label="Supervise a voxel" options={['Canopy', 'Trunk']}
      value={selection} onChange={setSelection} step={2} />} steps={[
      {
        name: 'Share', title: 'Compute the orchard once',
        detail: 'All three branches read the same volume. Each cell holds a compact description. A head is a small set of layers that turns those shared clues into the answer to one question.',
        output: 'BEV student\nShared features',
      },
      {
        name: 'Space', title: 'Where is there evidence of a surface?',
        detail: 'A pointwise layer gives an occupancy score at each location. Binary cross-entropy penalizes confident mistakes against reference geometry. A visibility mask excludes unknown space, so the student never learns that hidden means empty.',
        output: 'Pointwise layer\nOccupancy probability',
      },
      {
        name: 'Patch', title: `Where does the ${word} appear in the image?`,
        detail: `Project the center of each visible, occupied reference cell into the teacher’s patch grid. Interpolate between nearby patch vectors to sample the same place. This pairs the ${word} in 3D with its appearance in the picture.`,
        output: 'Reference geometry\n→ image coordinates',
      },
      {
        name: 'Local', title: 'Teach one voxel at a time',
        detail: 'A linear layer with a bias converts each selected feature to the teacher’s vector size. Normalize both vectors and penalize the angle between them with a cosine loss. The teacher stays fixed as the student learns.',
        output: 'Linear projection\n→ unit vector',
      },
      {
        name: 'Scene', title: 'Teach one summary per view',
        detail: 'Learned attention weights pool evidence from occupied cells. A small feed-forward network turns the result into a scene vector. Contrastive training rewards matching the paired image summary ahead of summaries from other frames, in both directions.',
        output: 'Attention pooling\n→ scene vector',
      },
    ]}>
      {() => (
        <Scene height={460} label="A shared feature volume feeds an occupancy predictor, a local feature projector and an attention-pooled scene head">
          <Wire step={1} d="M161 236 L249 188 V79 H394" />
          <Wire step={3} d="M169 246H317 M383 227H470" />
          <Wire step={4} d="M163 263 L249 310 V378 H515" />
          <rect x="600" y="12" width="188" height="433" fill="var(--la-surface)" stroke="var(--la-muted)"
            strokeDasharray="4 5" fillOpacity=".4" rx="10" />
          {[79, 227, 378].map((y, i) => (
            <g key={y} transform={`translate(0 ${y})`}>
              <path className="la-guide" d={`M${[475, 570, 555][i]} 0H635`} />
              <text x={[536, 586, 579][i]} y="6" className="la-node-label">↔</text>
            </g>
          ))}
          <Target x={121} y={245} step={0} label="Shared voxel features">
            <Plate size={96} depth={22} face="Shared" badge="BEV" />
            <TreeVolume hot={trunk ? 'trunk' : 'canopy'} />
            <text className="la-node-label" y="112">One volume</text>
          </Target>
          <Module x={413} y={66} icon={Binary} step={1} label="Occupancy" size={60} />
          <Target step={1} label="Reference geometry" x={694} y={75}>
            <Plate size={68} depth={10}><FeatureGrid r={55} /></Plate>
            <text className="la-node-label" y="69">Reference</text>
          </Target>
          <Target step={3} x={345} y={222} label="Linear voxel head">
            <Chip icon={Focus} ink size={59} />
            <text className="la-node-label" y="81">Linear</text>
          </Target>
          <Target step={2} x={696} y={223} label="Match the teacher's image patch">
            <g transform="scale(.81)"><CameraFrame trunk={trunk} /></g>
            <text className="la-node-label" y="80">Teacher patch</text>
          </Target>
          <Target step={3} x={518} y={227} label="Predicted local embedding">
            <Vector x={0} y={0} seed={trunk ? 3 : 2} />
            <text className="la-node-label" y="77">Prediction</text>
          </Target>
          <Module step={4} x={344} y={359} size={49} icon={Combine} label="Pool" />
          <Module step={4} x={515} y={350} size={49} icon={Network} layers={2} label="Project" />
          <Target step={4} x={690} y={373} label="Whole scene embedding">
            <Vector x={0} y={0} seed={1} />
            <text className="la-node-label" y="57">Teacher scene</text>
          </Target>
        </Scene>
      )}
    </Trace>
  );
}

export function Gathering() {
  const [order, setOrder] = useState(1);
  const sparse = order === 1;
  const cells = Array.from({ length: 12 }, (_, i) => i);
  const occupied = [1, 5, 6, 9];
  const work = sparse ? occupied : cells;
  const row = (count: number, i: number) => 183 + (i - (count - 1) / 2) * 21;
  return (
    <Trace name="Training memory" controls={<Switch label="Order of operations"
      options={['Expand first', 'Select first']} value={order} onChange={setOrder} step={1} />} steps={[
      {
        name: 'Mask', title: 'Pick the cells with a teacher target',
        detail: 'Each short strip represents the features of one cell in a slice of the map. The orange marks come from the reference geometry. Only those cells have a surface we can match to an image patch.',
        output: 'Orange = visible surface\nGray = no target',
      },
      {
        name: 'Project', title: sparse ? 'Expand just the selected rows' : 'Expand every row, even the unused ones',
        detail: sparse ? 'Collect the marked cells first. The same linear layer now runs on a much shorter list. The empty slots in the middle show the temporary storage we avoid allocating.' :
          'The middle column stores a long vector for every cell. Most of these never reach a comparison with the teacher. Try Select first to skip this work.',
        output: sparse ? 'Compact temporary array' : 'Dense temporary array',
      },
      {
        name: 'Check', title: 'Compare the same four predictions',
        detail: 'Both orders produce exactly the same rows on the right. Each calculation reads one cell independently. The size of the intermediate array changes, but the training examples stay the same.',
        output: 'Same selected features\nSame training loss',
      },
    ]}>
      {() => (
        <Scene height={358} label="Only orange input rows have patch targets. Selecting them before expansion shrinks the temporary feature array.">
          <rect x="285" y="52" width="230" height="262" className="la-guide" rx="6" />
          {work.map((cell, i) => <Wire key={cell} step={1}
            d={`M153 ${row(cells.length, cell)}L313 ${row(work.length, i)}`} />)}
          {occupied.map((cell, i) => <Wire key={cell} step={2}
            d={`M487 ${row(work.length, work.indexOf(cell))}L608 ${row(occupied.length, i)}`} />)}
          {[cells, work, occupied].map((column, step) => {
            const name = ['Cell features', 'Temporary array', 'Predictions'][step];
            return <Target key={name} step={step} label={name} x={[109, 400, 695][step]} y={0}>
              <text className="la-node-label" y="34">{name}</text>
              {column.map((cell, i) => {
                const on = occupied.includes(cell);
                const width = step === 0 ? 90 : 174;
                return <g key={cell} transform={`translate(${-width / 2} ${row(column.length, i) - 8})`}>
                  <rect width={width} height="16" fill="var(--la-surface)" stroke={on ? accent : 'var(--la-line)'} />
                  {Array.from({ length: step === 0 ? 5 : 16 }, (_, j) => {
                    const dx = width / (step === 0 ? 5 : 16);
                    return <rect key={j} x={dx * j + 1} y="1" width={dx - 2} height="14" fill={on ? accent : ink}
                      opacity={.1 + ((cell * 7 + j * 5) % 13) / (on ? 15 : 45)} />;
                  })}
                </g>;
              })}
            </Target>;
          })}
        </Scene>
      )}
    </Trace>
  );
}
