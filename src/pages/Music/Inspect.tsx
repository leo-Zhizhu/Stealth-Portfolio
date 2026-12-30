import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Rotate3D } from 'lucide-react';
import type { Track } from '../../data/music';
import { caseWidth } from './arrangements';
import { JewelCase } from './JewelCase';

interface Props {
  track: Track;
  onBack: () => void;
  onStep: (step: number) => void;
}

export function Inspect({ track, onBack, onStep }: Props) {
  const [open, setOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const object = useRef<HTMLButtonElement>(null);
  const rotation = useRef({ x: -5, y: 9 });
  const drag = useRef<{ id: number; x: number; y: number; pitch: number; yaw: number } | null>(null);
  const moved = useRef(false);
  const source = track.url.includes('bilibili.com') ? 'Bilibili'
    : track.url.includes('163.com') ? '网易云音乐' : 'Apple Music';

  useLayoutEffect(() => {
    const root = stage.current!;
    function fitCase() {
      const w = root.clientWidth;
      const h = root.clientHeight;
      const closed = Math.min(w * .78, h * .73);
      const unfolded = Math.min(w * .44, h * .64);
      root.style.setProperty('--closed', String(closed / caseWidth));
      root.style.setProperty('--unfolded', String(unfolded / caseWidth));
    }
    fitCase();
    const observer = new ResizeObserver(fitCase);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  function start(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    drag.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      pitch: rotation.current.x, yaw: rotation.current.y,
    };
    moved.current = false;
  }

  function rotate(event: PointerEvent) {
    const from = drag.current;
    if (!from || event.pointerId !== from.id) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (!moved.current && Math.hypot(dx, dy) < 4) return;
    if (!moved.current) {
      event.currentTarget.setPointerCapture(event.pointerId);
      moved.current = true;
    }
    const speed = event.pointerType === 'touch' ? .84 : .48;
    const x = from.pitch - dy * speed;
    const y = from.yaw + dx * speed;
    rotation.current = { x, y };
    object.current!.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
    object.current!.style.setProperty('--shine', `${.8 * y - x}deg`);
    object.current!.style.setProperty('--glint', `${75 * Math.sin((y - x) * Math.PI / 90)}%`);
  }

  function stop(event: PointerEvent) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }

  const toggle = () => setOpen(value => !value);

  return (
    <>
      <div className="music-stage inspect" ref={stage} onPointerDown={start}
        onPointerMove={rotate} onPointerUp={stop} onPointerCancel={stop}>
        <div className={`music-slot${open ? ' unfolded' : ''}`}>
          <button ref={object} className="music-object" type="button" aria-expanded={open}
            aria-label={open ? 'Close CD case' : 'Open CD case'}
            onClick={event => { if (!moved.current || !event.detail) toggle(); }}>
            <JewelCase track={track} open={open} priority />
          </button>
        </div>
      </div>
      <div className="music-info">
        <button type="button" className="music-icon" aria-label="Previous track" onClick={() => onStep(-1)}>
          <ChevronLeft size={21} />
        </button>
        <div aria-live="polite">
          <h1>{track.title}</h1>
          <p>{track.artist}</p>
          <a href={track.url} target="_blank" rel="noopener noreferrer">
            {source} <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
        <button type="button" className="music-icon" aria-label="Next track" onClick={() => onStep(1)}>
          <ChevronRight size={21} />
        </button>
      </div>
      <div className="music-dock">
        <button type="button" onClick={onBack}><ArrowLeft size={15} /> Back</button>
        <button type="button" aria-expanded={open} onClick={toggle}>{open ? 'Close case' : 'Open case'}</button>
        <span><Rotate3D size={15} /> Drag to rotate</span>
      </div>
    </>
  );
}
