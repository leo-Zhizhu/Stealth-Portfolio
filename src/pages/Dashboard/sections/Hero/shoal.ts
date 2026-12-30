import { drawShark, makeAtlas, makeSpine, type Shark, type Species } from './shark';

interface Point { x: number; y: number }

function steer(shark: Shark, target: Point, room: number, dt: number) {
  const angle = Math.atan2(target.y - shark.y, target.x - shark.x);
  const delta = angle - shark.heading;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const limit = 1.12 + shark.burst * 1.4 + (1 - room) * 0.45;
  shark.heading += Math.max(-limit, Math.min(limit, turn * 2.6)) * dt;
  const cruise = 0.19 + 0.032 * Math.sin(shark.phase);
  const stride = cruise * (0.7 + 0.3 * room) + shark.burst * 0.62 * room;
  const distance = dt * stride * shark.length;
  shark.x += Math.cos(shark.heading) * distance;
  shark.y += Math.sin(shark.heading) * distance;
  shark.phase += dt * (2.65 + shark.burst * 4);
  shark.burst *= Math.exp(-dt * 2.4);
}

export function startShoal(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (ctx) return animate(canvas, ctx);
}

function animate(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let tile = 0, width = 0, height = 0, inset = 0, unit = 0;
  let atlas: HTMLCanvasElement;
  let sharks: Shark[] = [];
  let hover: Point | undefined;
  let splash: (Point & { age: number }) | undefined;
  let time = 0, last = 0, frame = 0;
  let visible = false;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, 2);
    const compact = canvas.clientWidth === canvas.parentElement?.clientWidth;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    tile = Math.round(ratio * (compact ? 3.5 : 5));
    unit = tile / ratio;
    atlas = makeAtlas(tile, dark.matches);
    width = canvas.width / tile;
    height = canvas.height / tile;
    inset = compact ? 0 : width * 0.31;
    const water = width - inset;
    const scale = Math.min(water, height * (compact ? 1.35 : 1.05));
    function fish(species: Species, x: number, y: number, size: number, heading: number): Shark {
      return {
        species, x: inset + x * water, y: y * height, length: size * scale,
        phase: x * 12, heading, burst: 0, spine: makeSpine(heading),
      };
    }
    sharks = [
      fish('whale', 0.19, 0.48, 0.61, compact ? 2.73 : 2.49),
      fish('tiger', 0.71, 0.22, 0.47, compact ? -2.30 : -1.93),
      fish('hammerhead', 0.66, 0.73, 0.49, -0.21),
    ];
    hover = splash = undefined;
    refresh();
  }

  function swim(shark: Shark, index: number, dt: number, curious: boolean) {
    // Steer toward a point ahead on a loose orbit. Its moving center and
    // changing radii let the sharks meander back after following the pointer.
    const water = width - inset;
    const cx = inset + water * (0.5 + 0.06 * Math.sin(time * 0.34 + index * 2));
    const cy = height * (0.48 + 0.048 * Math.cos(time * 0.43 + index * 3));
    const rx = water * (0.34 + 0.054 * Math.cos(time * 0.46 + index * 3));
    const ry = height * (0.315 + 0.05 * Math.sin(time * 0.37 + index * 2));
    const next = Math.atan2((shark.y - cy) / ry, (shark.x - cx) / rx) - 0.83;
    const target = { x: cx + rx * Math.cos(next), y: cy + ry * Math.sin(next) };
    if (hover && !splash && curious) {
      const distance = Math.hypot(hover.x - shark.x, hover.y - shark.y) / shark.length;
      const curiosity = Math.max(0, Math.min(1, (1.1 - distance) * 1.8));
      target.x += (hover.x - target.x) * curiosity;
      target.y += (hover.y - target.y) * curiosity;
    }
    if (splash && splash.age < 0.42 && shark.burst > 0.1) {
      target.x = 2 * shark.x - splash.x;
      target.y = 2 * shark.y - splash.y;
    }
    // Leave a little space around nearby bodies when paths cross.
    for (const neighbor of sharks) {
      if (neighbor === shark) continue;
      for (let i = 0; i < neighbor.spine.length; i += 4) {
        const joint = neighbor.spine[i];
        const dx = shark.x - joint.x, dy = shark.y - joint.y;
        const range = (shark.length + neighbor.length) * 0.2;
        const force = Math.max(0, 1 - Math.hypot(dx, dy) / range);
        target.x += dx * force * 1.8;
        target.y += dy * force * 1.8;
      }
    }
    // Keep steering goals inside the water. Ease out of a dash near a bank
    // so even repeated taps leave enough room for a smooth turn.
    const margin = shark.length * 0.20;
    target.x = Math.max(inset + margin, Math.min(width - margin, target.x));
    target.y = Math.max(margin, Math.min(height - margin, target.y));
    const edge = Math.min(shark.x - inset, width - shark.x, shark.y, height - shark.y);
    const room = Math.max(0, Math.min(1, (edge / shark.length - 0.11) * 4));
    steer(shark, target, room, dt);
  }

  function drawMinnows() {
    ctx.fillStyle = dark.matches ? '#d6d3df66' : '#625c704f';
    const span = width - inset + 30;
    for (let group = 0; group < 4; group++) {
      const direction = group % 2 ? -1 : 1;
      const center = (time * 5 + (group + 0.5) * span * 0.68) % span - 15;
      for (let i = 0; i < 16; i++) {
        let x = (direction > 0 ? inset + center : width - center) + Math.cos(i * 131) * 13;
        let y = height * (0.14 + group * 0.246) + Math.sin(i * 42 + group) * 3 + Math.sin(x * 0.09 + time) * 3;
        const point = splash ?? hover;
        if (point) {
          const dx = x - point.x, dy = y - point.y;
          const scatter = Math.max(0, 1 - Math.hypot(dx, dy) / 23);
          x += dx * scatter;
          y += dy * scatter;
        }
        ctx.fillRect(Math.round(x * tile), Math.round(y * tile), tile * (i % 2 ? 1 : 0.55), tile * 0.25);
      }
    }
  }

  function draw(now: number) {
    const dt = last ? Math.max(0, Math.min((now - last) / 1000, 0.05)) : 0;
    last = now;
    time += dt;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawMinnows();
    const curious = hover && nearest(hover);
    for (let i = 0; i < sharks.length; i++) {
      const shark = sharks[i];
      swim(shark, i, dt, shark === curious);
      drawShark(ctx, atlas, shark, dt);
    }
    if (splash) {
      splash.age += dt;
      if (splash.age >= 0.9) splash = undefined;
    }
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    if (reduced.matches || !visible || document.hidden) hover = splash = undefined;
    if (visible && !document.hidden && atlas) draw(performance.now());
  }

  // Canvas-relative coordinates avoid style or layout reads on pointer input.
  function move(event: PointerEvent) {
    if (event.pointerType === 'touch' || reduced.matches) return;
    hover = { x: event.offsetX / unit, y: event.offsetY / unit };
  }

  function nearest(point: Point) {
    let closest = sharks[0], best = Infinity;
    for (const shark of sharks) {
      const distance = Math.hypot(shark.x - point.x, shark.y - point.y);
      if (distance < best) {
        closest = shark;
        best = distance;
      }
    }
    return closest;
  }

  function leave() {
    hover = undefined;
  }

  function click(event: MouseEvent) {
    if (reduced.matches) return;
    splash = { x: event.offsetX / unit, y: event.offsetY / unit, age: 0 };
    for (const shark of sharks) {
      const distance = Math.hypot(shark.x - splash.x, shark.y - splash.y);
      shark.burst = Math.max(0, 1 - distance / shark.length);
    }
  }

  const bounds = new ResizeObserver(resize);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  bounds.observe(canvas);
  viewport.observe(canvas);
  document.addEventListener('visibilitychange', refresh);
  dark.addEventListener('change', resize);
  reduced.addEventListener('change', refresh);
  canvas.addEventListener('pointermove', move, { passive: true });
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('click', click);
  return () => {
    cancelAnimationFrame(frame);
    bounds.disconnect();
    viewport.disconnect();
    document.removeEventListener('visibilitychange', refresh);
    dark.removeEventListener('change', resize);
    reduced.removeEventListener('change', refresh);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerleave', leave);
    canvas.removeEventListener('click', click);
  };
}
