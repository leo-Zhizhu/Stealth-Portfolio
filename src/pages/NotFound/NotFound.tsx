import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { grow, paint } from './mycelium';
import './NotFound.css';

function Colony({ seed, corner }: { seed: number; corner?: 'top' | 'bottom' }) {
  const base = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  // Keep a fixed, high-resolution drawing surface so resizing never restarts growth.
  const size = corner ? { width: 600, height: 600 } : { width: 2096, height: 916 };

  useLayoutEffect(() => {
    const trails = base.current?.getContext('2d');
    const tips = overlay.current?.getContext('2d');
    if (!trails || !tips) return;
    trails.canvas.parentElement?.setAttribute('data-ready', '');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let request: number;

    const start = () => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(time => {
        for (const context of [trails, tips]) {
          context.resetTransform();
          context.clearRect(0, 0, context.canvas.width, context.canvas.height);
          context.scale(2, 2);
          if (!corner) context.translate(24, 24);
        }
        const render = paint(grow(seed, !!corner), trails, tips);
        const tick = (now: number) => {
          // Start with visible seeds and slow down as the last tendrils unfurl.
          const elapsed = (now - time) / 1000;
          const age = 0.2 + elapsed + 0.38 * Math.sin(Math.min(elapsed / 4.3, 1) * Math.PI);
          if (render(still.matches ? Infinity : age)) {
            request = requestAnimationFrame(tick);
          }
        };
        tick(time);
      });
    };

    start();
    still.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(request);
      still.removeEventListener('change', start);
    };
  }, [corner, seed]);

  return (
    <div className={corner ? `nf-corner nf-${corner}` : 'nf-digits'} aria-hidden="true">
      {!corner && <span>404</span>}
      <canvas ref={base} {...size} />
      <canvas ref={overlay} {...size} />
    </div>
  );
}

export function NotFound() {
  const [seed, setSeed] = useState(404);

  useEffect(() => {
    const original = document.title;
    document.title = '404 · Page not found | Zhu (Leo) Zhi';
    return () => { document.title = original; };
  }, []);

  return (
    <section className="not-found">
      <Colony corner="top" seed={seed + 9} />
      <Colony corner="bottom" seed={seed + 21} />
      <Colony seed={seed} />
      <h1 aria-label="404 Page not found">Page not found<span aria-hidden="true">.</span></h1>
      <Link className="nf-home" to="/dashboard" replace>
        Return home <ArrowUpRight size={17} aria-hidden="true" />
      </Link>
      <button type="button" className="nf-replay" onClick={() => setSeed(s => s + 1)}>
        <RotateCcw size={15} aria-hidden="true" /> Replay
      </button>
    </section>
  );
}
