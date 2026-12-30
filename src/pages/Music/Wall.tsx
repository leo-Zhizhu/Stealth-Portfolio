import { useLayoutEffect, useRef } from 'react';
import { tracks } from '../../data/music';
import { caseSize, caseWidth, place, type Arrangement } from './arrangements';
import { JewelCase } from './JewelCase';

interface Props {
  mode: Arrangement;
  center: number;
  onCenter: (index: number) => void;
  onSelect: (index: number) => void;
}

const count = tracks.length;
const wrap = (x: number) => ((x % count) + count) % count;

export function Wall({ mode, center, onCenter, onSelect }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const start = useRef(center);

  useLayoutEffect(() => {
    const root = stage.current!;
    const slots = Array.from(root.querySelectorAll<HTMLElement>('.music-slot'));
    const buttons = slots.map(slot => slot.querySelector('button')!);
    const artwork = slots.map(slot => slot.querySelector<HTMLImageElement>('.jewel-disc img')!);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let position = start.current;
    let target = position;
    let width = 0;
    let height = 0;
    let size = 0;
    let frame = 0;
    let lastFrame = 0;
    let snapTimer = 0;
    let drag: { id: number; x: number; y: number; origin: number } | null = null;
    let moved = false;

    function render(enter = false) {
      const index = wrap(Math.round(position));
      if (index !== start.current) {
        start.current = index;
        onCenter(index);
      }
      slots.forEach((slot, i) => {
        const d = wrap(i - position + count / 2) - count / 2;
        const pose = place(mode, d, width < height);
        const x = pose.x * size;
        const y = pose.y * size;
        const outside = Math.abs(x) > width / 2 + size * .85 || Math.abs(y) > height / 2 + size * .85;
        if (outside || (mode === 'Arc' && Math.abs(d) > 4)) {
          if (!slot.hidden) slot.hidden = true;
          return;
        }
        // Native lazy loading sees the offscreen start of the entrance
        // animation. Request this window (plus one case of overscan) now.
        if (slot.hidden || enter) {
          slot.hidden = false;
          artwork[i].loading = 'eager';
        }
        slot.style.zIndex = String(count + Math.round(pose.depth));
        slot.style.transform = `translate3d(${x}px,${y}px,0) scale(${size * pose.scale / caseWidth})`;
        buttons[i].style.transform = pose.angle;
        if (enter && !reduce.matches) {
          slot.animate([
            { translate: `0 ${height * .94}px`, rotate: `${-d * 6}deg`, opacity: 0 },
            { opacity: 1, offset: .28 },
            { translate: '0 0', rotate: '0deg', opacity: 1 },
          ], { duration: 640, delay: Math.abs(d) * 47, easing: 'cubic-bezier(.16,.8,.23,1)', fill: 'backwards' });
        }
      });
      if (root.contains(document.activeElement) && document.activeElement !== buttons[index]) {
        buttons[index].focus({ preventScroll: true });
      }
    }

    // Keep high-frequency input and interpolation out of React, and stop the
    // frame loop once the wall settles. Time-based damping works at 60/120 Hz.
    function tick(now: number) {
      const dt = Math.min(now - lastFrame, 40);
      lastFrame = now;
      position += (target - position) * (1 - Math.exp(-dt / 67));
      if (drag || reduce.matches || Math.abs(target - position) < .001) position = target;
      render();
      frame = position === target ? 0 : requestAnimationFrame(tick);
    }

    function update(next: number) {
      target = next;
      if (!frame) {
        lastFrame = performance.now() - 10;
        frame = requestAnimationFrame(tick);
      }
    }

    function resize(enter = false) {
      width = root.clientWidth;
      height = root.clientHeight;
      size = caseSize(mode, width, height);
      render(enter);
    }

    function wheel(event: WheelEvent) {
      if (event.ctrlKey || drag) return;
      event.preventDefault();
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const pixels = event.deltaMode === 1 ? delta * 18 : event.deltaMode === 2 ? delta * height : delta;
      update(target + Math.max(-2, Math.min(2, pixels / 120)));
      clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => update(Math.round(target)), 135);
    }

    function down(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary) return;
      clearTimeout(snapTimer);
      moved = false;
      target = position;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: position };
    }

    function move(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved) {
        root.setPointerCapture(event.pointerId);
        root.classList.add('is-dragging');
        moved = true;
      }
      const horizontal = mode === 'Arc' || mode === 'Shelf';
      const delta = horizontal ? -dx : Math.abs(dx) > Math.abs(dy) ? -dx : mode === 'Wave' ? -dy : dy;
      update(drag.origin + delta / (size * (mode === 'Arc' ? .85 : .29)));
    }

    function up(event: PointerEvent) {
      if (event.pointerId !== drag?.id) return;
      drag = null;
      root.classList.remove('is-dragging');
      update(Math.round(target));
    }

    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
      const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      clearTimeout(snapTimer);
      update(Math.round(target) + direction);
    }

    resize(true);
    const observer = new ResizeObserver(() => resize());
    observer.observe(root);
    root.addEventListener('wheel', wheel, { passive: false });
    root.addEventListener('pointerdown', down);
    root.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    return () => {
      observer.disconnect();
      clearTimeout(snapTimer);
      cancelAnimationFrame(frame);
      for (const slot of slots) slot.getAnimations().forEach(animation => animation.cancel());
      root.removeEventListener('wheel', wheel);
      root.removeEventListener('pointerdown', down);
      root.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
    };
  }, [mode, onCenter]);

  return (
    <div className={`music-stage wall wall-${mode}`} ref={stage} aria-label="CD wall">
      {tracks.map((track, i) => (
        <div className="music-slot" key={track.url}>
          <button className="music-object" type="button" tabIndex={i === center ? 0 : -1}
            aria-label={`${track.title} — ${track.artist}`} onClick={() => onSelect(i)}>
            <JewelCase track={track} priority={Math.abs(center - i) <= 1} />
          </button>
        </div>
      ))}
    </div>
  );
}
