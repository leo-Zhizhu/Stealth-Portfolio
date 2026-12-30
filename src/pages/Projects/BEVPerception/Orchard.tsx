import { useEffect, useRef, useState } from 'react';
import { Axis3D, Expand, Pause, PersonStanding, Play, Rotate3D, Scan, X } from 'lucide-react';

const layers = ['Field', 'Occupancy', 'Semantics'] as const;
const categories = ['canopy', 'trunk', 'person', 'bird'] as const;
export interface OrchardView {
  time: number;
  yaw: number;
  pitch: number;
  layer: typeof layers[number];
  query: typeof categories[number] | null;
}

const home = { yaw: .52, pitch: .67 };

export function Orchard() {
  const panel = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const timeline = useRef<HTMLInputElement>(null);
  const view = useRef<OrchardView>({ ...home, layer: 'Field', query: null, time: 0 });
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const [layer, setLayer] = useState<OrchardView['layer']>('Field');
  const [query, setQuery] = useState<OrchardView['query']>(null);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [above, setAbove] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [ready, setReady] = useState(false);
  const draw = useRef(() => {});

  useEffect(() => {
    let active = true;
    let dispose: (() => void) | undefined;
    const surface = canvas.current!;
    import('./renderOrchard').then(({ createOrchard }) => {
      if (!active) return;
      const renderer = createOrchard(surface);
      dispose = renderer.dispose;
      draw.current = () => renderer.draw(view.current);
      draw.current();
      setReady(true);
    }).catch(() => { if (active) setFallback(true); });
    const size = new ResizeObserver(() => draw.current());
    size.observe(surface);
    function lost() {
      draw.current = () => {};
      setFallback(true);
    }
    surface.addEventListener('webglcontextlost', lost);
    return () => {
      active = false;
      size.disconnect();
      surface.removeEventListener('webglcontextlost', lost);
      draw.current = () => {};
      dispose?.();
    };
  }, []);

  useEffect(() => {
    if (!ready || fallback || !playing) return;
    let frame = 0, last = 0;
    function tick(now: number) {
      if (now - last >= 1000 / 36) {
        const state = view.current;
        if (last) state.time = (state.time + Math.min(.1, (now - last) / 1000)) % 16;
        last = now;
        if (timeline.current) timeline.current.value = String(state.time);
        draw.current();
      }
      frame = requestAnimationFrame(tick);
    }
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    visibility.observe(canvas.current!);
    return () => {
      visibility.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ready, fallback, playing]);

  function seek(t: number) {
    setPlaying(false);
    view.current.time = t;
    timeline.current!.value = String(t);
    draw.current();
  }
  function rotate(yaw: number, pitch: number) {
    setAbove(false);
    view.current.yaw = yaw;
    view.current.pitch = Math.max(.3, Math.min(1.55, pitch));
    draw.current();
  }
  function maximize() {
    const dialog = panel.current!;
    const container = dialog.parentElement!;
    if (!expanded) container.style.height = dialog.offsetHeight + 'px';
    dialog.close();
    if (expanded) {
      container.style.removeProperty('height');
      dialog.show();
    } else dialog.showModal();
    setExpanded(!expanded);
  }
  const Mode = above ? Axis3D : Scan;
  const Toggle = playing ? Pause : Play;
  const Zoom = expanded ? X : Expand;

  return (
    <div className="bev-player">
      <dialog ref={panel} open aria-label="Interactive orchard simulation"
        onCancel={event => { event.preventDefault(); if (expanded) maximize(); }}>
        <figure className="la-trace bev-orchard">
          <div className="la-toolbar">
            <strong>Orchard run</strong>
            {!fallback && <>
              <button type="button" title={above ? 'Return to 3D view' : 'Bird’s-eye view'} aria-pressed={above} onClick={() => {
                Object.assign(view.current, above ? home : { yaw: 0, pitch: Math.PI / 2 - .001 });
                setAbove(!above);
                draw.current();
              }}><Mode size={17} /></button>
              <button type="button" title="Jump to crossing" onClick={() => seek(0)}><PersonStanding size={18} /></button>
              <button type="button" title={playing ? 'Pause run' : 'Play run'} onClick={() => setPlaying(!playing)}><Toggle size={15} fill="currentColor" /></button>
            </>}
            <button type="button" title={expanded ? 'Close expanded view' : 'Expand simulation'} onClick={maximize}><Zoom size={16} /></button>
          </div>
          <div className="bev-stage">
            {fallback ? <img src={new URL(`./stills/${layer}.webp`, import.meta.url).href} alt={`Orchard crossing in the ${layer} view`} /> :
              <canvas ref={canvas} tabIndex={0} role="img" aria-label="Farm rover moving between rows of trees. Drag or use the arrow keys to orbit."
                onPointerDown={e => {
                  if (!e.isPrimary) return;
                  const { yaw, pitch } = view.current;
                  drag.current = { x: e.clientX, y: e.clientY, yaw, pitch };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={e => {
                  const start = drag.current;
                  if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  rotate(start.yaw - (e.clientX - start.x) * .009, start.pitch + (e.clientY - start.y) * .007);
                }}
                onLostPointerCapture={() => { drag.current = null; }}
                onKeyDown={e => {
                  if (!e.key.startsWith('Arrow')) return;
                  e.preventDefault();
                  const { yaw, pitch } = view.current;
                  rotate(yaw + (e.key === 'ArrowRight' ? .14 : e.key === 'ArrowLeft' ? -.14 : 0),
                    pitch + (e.key === 'ArrowUp' ? .12 : e.key === 'ArrowDown' ? -.12 : 0));
                }} />}
            <span>{fallback ? 'Still preview' : ready ? <><Rotate3D size={14} /> {query ? 'Stronger color = closer match' : 'Drag to orbit'}</> : 'Loading orchard…'}</span>
          </div>
          {!fallback && <input type="range" aria-label="Position in simulated drive" ref={timeline} min="0" max="16" step=".01" defaultValue="0"
            onChange={e => seek(Number(e.target.value))} />}
          <div className="la-steps" role="group" aria-label="Perception layer">
            {layers.map((option, i) => (
              <button key={option} type="button" aria-current={layer === option ? 'step' : undefined}
                aria-pressed={layer === option} onClick={() => {
                  setLayer(option);
                  setQuery(null);
                  Object.assign(view.current, { layer: option, query: null });
                  draw.current();
                }}><span>0{i + 1}</span>{option}</button>
            ))}
          </div>
          <figcaption aria-live="polite">
            {layer === 'Field' && 'The rover travels between trees. Watch for a crossing.'}
            {layer === 'Occupancy' && 'Blocks show occupied space. Lighter blocks sit higher up.'}
            {layer === 'Semantics' && <div className="bev-key">
              {categories.map(item => <button type="button" key={item} disabled={fallback}
                aria-pressed={query === item} onClick={() => {
                  const value = query === item ? null : item;
                  setQuery(value);
                  view.current.query = value;
                  const t = view.current.time;
                  const absent = (value === 'bird' && t > 2.1 && t < 14.3)
                    || (value === 'person' && Math.abs((t + 4) % 8 - 4) > 3);
                  if (absent) seek(0);
                  else draw.current();
                }}>{item}</button>)}
            </div>}
          </figcaption>
        </figure>
      </dialog>
    </div>
  );
}
