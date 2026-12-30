import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Moon, Pause, Play, RotateCcw, Sun, type LucideIcon } from 'lucide-react';

export interface Step {
  name: string;
  title: string;
  detail: string;
  output: string;
}

interface Cursor {
  index: number;
  select: (index: number) => void;
}

const TraceContext = createContext<Cursor | null>(null);

interface TraceProps {
  name: string;
  steps: Step[];
  children: (cursor: Cursor) => ReactNode;
  controls?: ReactNode;
}

/** Each figure owns its clock. Leave a paused trace at the step the reader chose. */
export function Trace({ name, steps, children, controls }: TraceProps) {
  const figure = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [dark, setDark] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const last = steps.length - 1;
  const step = steps[index];
  // Allow time to read the caption and inspect the result before moving on.
  const duration = 1500 + step.detail.split(/\s+/).length * 270;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(figure.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !playing) return;
    const timer = window.setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 === last) setPlaying(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [playing, visible, index, last, duration]);

  function select(next: number) {
    setPlaying(false);
    setIndex(next);
  }

  const cursor = { index, select };
  const playLabel = playing ? 'Pause' : index === last ? 'Replay' : 'Play';
  const Toggle = playing ? Pause : index === last ? RotateCcw : Play;
  const Mode = dark ? Sun : Moon;

  return (
    <figure className="la-trace" data-dark={dark} data-visible={visible} data-playing={playing} ref={figure} aria-label={name}>
      <div className="la-toolbar">
        <strong>{name}</strong>
        <button type="button" title="Dark diagram" aria-label="Dark diagram" aria-pressed={dark} onClick={() => setDark(!dark)}><Mode size={16} /></button>
        <button type="button" aria-label="Previous step" disabled={index === 0} onClick={() => select(index - 1)}><ChevronLeft size={17} /></button>
        <button type="button" aria-label="Next step" disabled={index === last} onClick={() => select(index + 1)}><ChevronRight size={17} /></button>
        <button type="button" className="la-play" onClick={() => {
          setExpanded(false);
          if (index === last) setIndex(0);
          setPlaying(!playing);
        }}><Toggle size={13} />{playLabel}</button>
      </div>
      <TraceContext.Provider value={cursor}>
        {controls}
        {children(cursor)}
      </TraceContext.Provider>
      <div className="la-steps" role="group" aria-label="Trace steps"
        style={{ '--la-duration': `${duration}ms` } as CSSProperties}>
        {steps.map(({ name }, i) => (
          <button key={name} type="button" onClick={() => select(i)} aria-current={index === i ? 'step' : undefined}>
            <span>0{i + 1}</span>{name}
          </button>
        ))}
      </div>
      <figcaption>
        <div className="la-caption-heading">
          <strong>{expanded ? 'Step by step' : step.title}</strong>
          <button type="button" aria-expanded={expanded} onClick={() => {
            setPlaying(false);
            setExpanded(!expanded);
          }}>
            {expanded ? 'Show current step' : `Read all ${steps.length} steps`}
            <ChevronDown size={14} aria-hidden="true" />
          </button>
        </div>
        <div aria-live={expanded ? 'off' : 'polite'} aria-atomic="true">
          {steps.map(({ name, title, detail, output }, i) => (expanded || i === index) && (
            <div className="la-explanation" key={name}>
              <div>
                {expanded && <strong>{i + 1}. {name} · {title}</strong>}
                {detail}
              </div>
              <samp>{output}</samp>
            </div>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}

export function Switch({ label, options, value, onChange, step }: {
  label: string;
  options: string[];
  value: number;
  onChange: (index: number) => void;
  step: number | ((option: number) => number);
}) {
  const { select } = useContext(TraceContext)!;
  return (
    <div role="group" className="la-switch" aria-label={label}>
      <span>{label}</span>
      {options.map((option, i) => (
        <button key={option} type="button" aria-pressed={i === value} onClick={() => {
          onChange(i);
          select(typeof step === 'function' ? step(i) : step);
        }}>{option}</button>
      ))}
    </div>
  );
}

export function Scene({ children, height = 360, label }: { children: ReactNode; height?: number; label: string }) {
  return (
    <svg className="la-scene" viewBox={`0 0 800 ${height}`} role="group" aria-label={label}>
      {children}
    </svg>
  );
}

// Project a square to the ground plane. Keep the sides vertical and all
// lettering on the same axes as the hardware it belongs to.
const slope = 0.55;
interface PlateProps {
  size: number;
  depth?: number;
  ink?: boolean;
  face?: string;
  badge?: string;
  children?: ReactNode;
}

export function Plate({ size: r, depth: d = 18, ink, face, badge, children }: PlateProps) {
  const h = r * slope;
  const diamond = `0,-${h} ${r},0 0,${h} ${-r},0`;
  const side = `0,0 ${r},0 ${r},${d} 0,${d}`;
  return (
    <g className={ink ? 'la-plate ink' : 'la-plate'}>
      <polygon points={diamond} transform={`translate(0 ${d + 6})`} fill="var(--la-shadow)" />
      <g className="la-faces">
        <g transform={`matrix(1 ${slope} 0 1 ${-r} 0)`}>
          <polygon points={side} fill="var(--la-left)" />
          {face && <text x={r / 2} y={d * .67} fontSize={Math.min(16, d * .6)}>{face}</text>}
        </g>
        <g transform={`matrix(1 ${-slope} 0 1 0 ${h})`}>
          <polygon points={side} fill="var(--la-right)" />
          {badge ? <text x={r / 2} y={d * .66} fontSize={Math.min(14, d * .56)}>{badge}</text> :
            <path d={`M${r * .18} ${d * .48} h${r * .39}`} strokeWidth={d * .26} opacity=".55" strokeDasharray="1 2.5" />}
        </g>
        <polygon className="la-lid" points={diamond} fill="var(--la-lid)" />
      </g>
      <g fill="var(--la-edge)">
        <circle cx={-r + 9} r="1.3" /><circle cy={-h + 5} r="1.3" />
        <circle cy={h - 5} r="1.3" />
        <ellipse cx={r - 11} rx="3" ry="1.9" fill="var(--la-led)" />
      </g>
      {children}
    </g>
  );
}

export function Target({ step, label, x, y, children }: {
  step: number; label: string; x: number; y: number; children: ReactNode;
}) {
  const { index, select } = useContext(TraceContext)!;
  return (
    <g transform={`translate(${x} ${y})`} role="button" tabIndex={0} aria-label={label}
      className="la-target" aria-pressed={index === step} onClick={() => select(step)}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          select(step);
        }
      }}>
      <g className="la-lift">{children}</g>
    </g>
  );
}

export function Chip({ icon: Icon, size = 66, layers = 1, ink, face }: {
  icon: LucideIcon; size?: number; layers?: number; ink?: boolean; face?: string;
}) {
  const s = size * .59;
  return (
    <>
      {Array.from({ length: layers - 1 }, (_, i) => (
        <g key={i} transform={`translate(0 ${(layers - i - 1) * 21})`} className="la-under">
          <Plate size={size} depth={15} />
        </g>
      ))}
      <Plate size={size} ink={ink} face={face}>
        <g transform="matrix(.83 .45 -.83 .45 0 0)" color="var(--la-mark)">
          <Icon x={-s / 2} y={-s / 2} size={s} strokeWidth={2} />
        </g>
      </Plate>
    </>
  );
}

interface ModuleProps {
  step: number;
  x: number;
  y: number;
  label: string;
  icon: LucideIcon;
  above?: boolean;
  size?: number;
  layers?: number;
  ink?: boolean;
  face?: string;
}

export function Module({ x, y, step, label, above, size = 66, layers = 1, ...rest }: ModuleProps) {
  return (
    <Target step={step} label={label} x={x} y={y}>
      <Chip {...rest} size={size} layers={layers} />
      <text className="la-node-label" y={above ? -size * slope - 18 : size * slope + 47 + (layers - 1) * 21}>{label}</text>
    </Target>
  );
}

export function Wire({ d, step }: { d: string; step: number }) {
  const { index, select } = useContext(TraceContext)!;
  return (
    <g className="la-wire" data-active={step === index} onClick={() => select(step)} fill="none" aria-hidden="true">
      <path d={d} stroke="transparent" strokeWidth={16} />
      <path d={d} stroke="var(--la-muted)" strokeDasharray="3 4" />
      <path d={d} className="la-signal" pathLength="100" />
    </g>
  );
}
