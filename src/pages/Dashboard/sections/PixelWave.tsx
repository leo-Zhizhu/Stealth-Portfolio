import './PixelWave.css';

type Palette = 'spectrum' | 'cool';
interface Cell {
  x: number;
  y: number;
  depth: number;
  radius: number;
  edge: number;
  threshold: number;
  hue: number;
}

// Ordered dithering makes the wave break into a checkerboard as it thins out.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function playWave(canvas: HTMLCanvasElement, palette: Palette) {
  const animation = canvas.getAnimations()[0];
  const ctx = canvas.getContext('2d');
  if (!animation || !ctx) return;

  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.scale(ratio, ratio);

  // The wide banner sweeps in from the right. Taller cards bloom from below.
  const sideways = w > h * 2.4;
  const pitch = Math.max(3.5, Math.sqrt(w * h / 14000));
  const columns = Math.round(w / pitch);
  const rows = Math.round(h / pitch);
  const colors = Array.from({ length: 360 }, (_, hue) => `hsl(${hue} 98% 65%)`);
  const highlights = Array.from({ length: 360 }, (_, hue) => `hsl(${hue} 100% 81%)`);
  const cells: Cell[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const u = col / columns;
      const v = row / rows;
      const x = u * w;
      const y = v * h;
      const depth = sideways ? 1 - u : 1 - v;
      const across = (sideways ? v : u) * 2 - 1;
      const radius = Math.hypot(depth - 0.065, across * (sideways ? 0.27 : 0.65));

      // Distance inside the rounded edge, in CSS pixels.
      const dx = Math.min(x, w - x) - 19;
      const dy = Math.min(y, h - y) - 19;
      const edge = 19 + Math.max(0, Math.min(dx, dy)) - Math.hypot(Math.min(dx, 0), Math.min(dy, 0));
      // Keep the scattered outer pixels stable as the wave travels past them.
      const grain = ((col * 13 + row * 23 + row * col * 7) % 31) / 31;
      const threshold = bayer[(row % 4) * 4 + col % 4] / 18 + grain * 0.14;
      const hue = palette === 'cool' ? 151 + 68 * v + 20 * u : 51 - 122 * u - 22 * depth;
      cells.push({ x, y, depth, radius, edge, threshold, hue });
    }
  }

  // The CSS animation is the clock for both the dots and the title. Leaving
  // the card or enabling reduced motion cancels it and ends this loop.
  const draw = () => {
    const t = animation.effect?.getComputedTiming().progress;
    if (t == null) return;
    const start = clamp(t * 14) * clamp((0.28 - t) * 8);
    const front = (t - 0.13) * 3.15;
    const rim = clamp((t - 0.24) * 5);
    const hueShift = (palette === 'cool' ? 40 : -174) * clamp((t - 0.29) * 2.4);
    const rimWidth = 2 + 36 * clamp((0.83 - t) * 2.5) ** 2;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#080815';
    ctx.globalAlpha = 0.54 * clamp(t * 7) * clamp((0.7 - t) * 3.4);
    ctx.fillRect(0, 0, w, h);

    for (const cell of cells) {
      const { x, y, depth, radius, edge, threshold, hue } = cell;
      const flash = start * clamp(1 - Math.abs(depth - 0.1) * 4.5);
      const wave = clamp(1 - Math.abs(radius - front) * 3.4);
      const border = rim * clamp(1 - edge / rimWidth);
      const intensity = Math.max(flash * 0.8, wave, border);
      const alpha = clamp((intensity - threshold * 0.86) * 4);
      if (!alpha) continue;

      const size = pitch * (0.35 + intensity * 0.42);
      ctx.globalAlpha = alpha;
      const ink = wave > 0.84 - threshold * 0.18 ? highlights : colors;
      ctx.fillStyle = flash > 0.66 && threshold < 0.5 ? '#fff'
        : ink[Math.round(hue + hueShift + 360) % 360];
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    requestAnimationFrame(draw);
  };
  draw();
}

export function PixelWave({ palette }: { palette: Palette }) {
  return (
    <canvas className="pixel-wave" aria-hidden="true"
      onAnimationStart={event => playWave(event.currentTarget, palette)} />
  );
}
