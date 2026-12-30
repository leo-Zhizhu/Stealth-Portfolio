const lightInk = ['#11121b', '#323747', '#466595', '#808a99'];
const darkInk = ['#fbfaf8', '#d6dfe9', '#a2b9ef', '#8791a1'];

interface Point { x: number; y: number }
interface Grain extends Point { homeX: number; homeY: number; size: number; reach: number; speed: number }
interface Bloom extends Point { start: number; shape: number }

// Sample the same type, tracking and dimensions as the accessible heading.
// Jitter within each cell breaks up the grid without leaving holes in thin strokes.
function sample(heading: HTMLElement, width: number, height: number, em: number) {
  const mask = document.createElement('canvas');
  const ctx = mask.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  mask.width = Math.ceil(width * 2);
  mask.height = Math.ceil(height * 2);
  const style = getComputedStyle(heading);
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.letterSpacing = style.letterSpacing;
  const text = heading.textContent ?? '';
  const metrics = ctx.measureText(text);
  if (!metrics.width) return;
  ctx.scale(2 * width / metrics.width, 2);
  ctx.fillText(text, 0, (height + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2);
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data;

  const groups: Grain[][] = [[], [], [], []];
  const spacing = Math.max(1.25, em / 48);
  // Stable texture across theme changes, re-entry and resizes.
  let seed = 42;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (let row = 0; row < height; row += spacing) {
    for (let col = 0; col < width; col += spacing) {
      const x = col + (0.1 + 0.8 * random()) * spacing;
      const y = row + (0.1 + 0.8 * random()) * spacing;
      const pixel = Math.floor(y * 2) * mask.width + Math.floor(x * 2);
      if (x >= width || y >= height || pixels[pixel * 4 + 3] < 128) continue;
      const ink = random();
      const group = ink < 0.5 ? 0 : ink < 0.77 ? 1 : ink < 0.92 ? 2 : 3;
      groups[group].push({
        x, y, homeX: x, homeY: y,
        size: spacing * (0.60 + 0.49 * random()),
        reach: em * (0.287 + 0.034 * random()),
        speed: 0.74 + random() ** 3 * 1.7,
      });
    }
  }
  return groups.some(group => group.length) ? groups : undefined;
}

function flower(ctx: CanvasRenderingContext2D, bloom: Bloom, age: number, em: number) {
  const scale = Math.sin(Math.PI * age) ** 0.6 * em * 0.088;
  ctx.save();
  ctx.translate(bloom.x, bloom.y - age * em * 0.065);
  ctx.rotate(bloom.shape + age * 0.9);
  ctx.scale(scale, scale);
  ctx.lineWidth = 0.115;
  ctx.globalAlpha = 0.8 * Math.sin(Math.PI * age);
  ctx.beginPath();
  if (bloom.shape === 0) {
    for (let i = 0; i < 8; i++) {
      ctx.moveTo(0.16, 0.58);
      ctx.ellipse(0, 0.58, 0.16, 0.42, 0, 0, Math.PI * 2);
      ctx.rotate(Math.PI / 4);
    }
  } else if (bloom.shape === 1) {
    ctx.moveTo(0, -1);
    for (let i = 0; i < 4; i++) {
      ctx.quadraticCurveTo(0, 0, 1, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill();
  } else {
    for (let i = 0; i < 18; i++) {
      ctx.moveTo(0, 0.18);
      ctx.lineTo(0, 0.9);
      ctx.rotate(Math.PI / 9);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function startParticleName(canvas: HTMLCanvasElement) {
  const heading = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  if (!heading || !ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let groups: Grain[][] = [];
  let width = 0, height = 0, em = 0;
  let pointer: Point | undefined;
  let frame = 0, last = 0, changed = 0, release = 0;
  const blooms: Bloom[] = [];
  let shape = 0;

  const draw = (now: number, dt: number) => {
    const ink = dark.matches ? darkInk : lightInk;
    const settle = 1 - Math.exp(-dt * 7.5);
    const push = 1 - Math.exp(-dt * 48);
    const pad = em * 0.45;
    ctx.clearRect(-pad, -pad, width + 2 * pad, height + 2 * pad);
    for (let i = 0; i < groups.length; i++) {
      ctx.fillStyle = ink[i];
      ctx.beginPath();
      for (const p of groups[i]) {
        const ease = dt ? Math.min(1, settle * p.speed) : 1;
        p.x += (p.homeX - p.x) * ease;
        p.y += (p.homeY - p.y) * ease;
        // Push the actual grains onto a soft rim, leaving a wake as they return.
        if (pointer) {
          const dx = p.x - pointer.x, dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < p.reach * p.reach) {
            const force = (p.reach / Math.sqrt(d2 || 1) - 1) * push;
            p.x += dx * force;
            p.y += dy * force;
          }
        }
        ctx.moveTo(p.x + p.size / 2, p.y);
        ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.fillStyle = ctx.strokeStyle = ink[2];
    for (const bloom of blooms) {
      const age = (now - bloom.start) / 1300;
      if (age > 0 && age < 1) flower(ctx, bloom, age, em);
    }
  };

  function reset() {
    cancelAnimationFrame(frame);
    frame = last = release = 0;
    pointer = undefined;
    blooms.length = 0;
    draw(0, 0);
  }

  function tick(now: number) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
    last = now;
    if (release && now >= release) pointer = undefined;
    draw(now, dt);
    // A stationary pointer holds its clearing. At rest there is no frame loop.
    if (now - changed < 1500) frame = requestAnimationFrame(tick);
    else if (!pointer) reset();
    else frame = last = 0;
  }

  function wake() {
    changed = performance.now();
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function move(event: PointerEvent) {
    if (reduced.matches || !groups.length || !event.isPrimary) return;
    pointer = { x: event.offsetX, y: event.offsetY };
    release = 0;
    const prev = blooms.at(-1);
    const now = performance.now();
    if (!prev || (now - prev.start > 260 && Math.abs(pointer.x - prev.x) > em * 0.68)) {
      if (blooms.length === 4) blooms.shift();
      blooms.push({
        x: pointer.x, y: pointer.y < height * 0.64 ? -em * 0.06 : height + em * 0.035,
        shape: shape++ % 3, start: now,
      });
    }
    wake();
  }

  function leave(event: PointerEvent) {
    if (!pointer || !event.isPrimary || (event.type === 'pointerup' && event.pointerType === 'mouse')) return;
    if (event.pointerType === 'touch') release = performance.now() + 110;
    else pointer = undefined;
    wake();
  }

  const observer = new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    if (!width || !height) return;
    em = parseFloat(getComputedStyle(heading).fontSize);
    const ratio = 2;
    const pad = em * 0.45;
    const sampled = sample(heading, width, height, em);
    if (!sampled) {
      delete heading.dataset.ready;
      return;
    }
    groups = sampled;
    canvas.width = Math.ceil((width + 2 * pad) * ratio);
    canvas.height = Math.ceil((height + 2 * pad) * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, pad * ratio, pad * ratio);
    reset();
    heading.dataset.ready = '';
  });
  const viewport = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && (frame || pointer)) reset();
  });
  observer.observe(heading);
  viewport.observe(heading);
  reduced.addEventListener('change', reset);
  dark.addEventListener('change', reset);
  heading.addEventListener('pointermove', move, { passive: true });
  heading.addEventListener('pointerdown', move, { passive: true });
  heading.addEventListener('pointerleave', leave);
  heading.addEventListener('pointercancel', leave);
  heading.addEventListener('pointerup', leave);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    viewport.disconnect();
    reduced.removeEventListener('change', reset);
    dark.removeEventListener('change', reset);
    heading.removeEventListener('pointermove', move);
    heading.removeEventListener('pointerdown', move);
    heading.removeEventListener('pointerleave', leave);
    heading.removeEventListener('pointercancel', leave);
    heading.removeEventListener('pointerup', leave);
    delete heading.dataset.ready;
  };
}
