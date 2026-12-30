import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { duration } from './motion';
import { renderer } from './renderer';

const reducedMotion = '(prefers-reduced-motion: reduce)';

export function MarketMotion() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(() => !matchMedia(reducedMotion).matches);
  const [visible, setVisible] = useState(false);
  const elapsed = useRef(0);
  const draw = useRef<ReturnType<typeof renderer> | null>(null);

  useEffect(() => {
    const surface = canvas.current!;
    const resize = new ResizeObserver(() => {
      if (!surface.clientWidth || !surface.clientHeight) return;
      draw.current = renderer(surface);
      draw.current(elapsed.current);
    });
    resize.observe(surface);

    let inView = false;
    const sync = () => setVisible(inView && !document.hidden);
    const view = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    view.observe(surface);
    const media = matchMedia(reducedMotion);
    const changed = () => setPlaying(!media.matches);
    media.addEventListener('change', changed);
    document.addEventListener('visibilitychange', sync);
    return () => {
      resize.disconnect();
      view.disconnect();
      media.removeEventListener('change', changed);
      document.removeEventListener('visibilitychange', sync);
      draw.current = null;
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    let previous = 0;
    let frame: number;
    const tick = (now: number) => {
      const delta = previous ? Math.min(75, now - previous) : 0;
      previous = now;
      elapsed.current = (elapsed.current + delta) % duration;
      draw.current?.(elapsed.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, visible]);

  return (
    <button type="button" className="em-motion" onClick={() => setPlaying(!playing)}
      aria-label={playing ? 'Pause earnings animation' : 'Play earnings animation'}
      aria-description="Letters from fictional earnings reports orbit and gather into candlesticks, then form a new report.">
      <canvas ref={canvas} aria-hidden="true" />
      {playing ? <Pause className="em-pause" size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
    </button>
  );
}
