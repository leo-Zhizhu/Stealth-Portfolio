import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Moon, Pause, Play, RotateCcw, Sun } from 'lucide-react';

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
  label: string; options: string[]; value: number; onChange: (index: number) => void; step: number;
}) {
  const { select } = useContext(TraceContext)!;
  return (
    <div role="group" className="la-switch" aria-label={label}>
      <span>{label}</span>
      {options.map((option, i) => (
        <button key={option} type="button" aria-pressed={i === value} onClick={() => {
          onChange(i);
          select(step);
        }}>{option}</button>
      ))}
    </div>
  );
}
