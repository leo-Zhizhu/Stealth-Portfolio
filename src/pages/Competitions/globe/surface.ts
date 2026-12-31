// Adapted from Aditya Sur's Fabric Kit Globe (MIT, see public/fabric-kit-LICENSE.txt).
// The half-degree grid is Natural Earth 1:50m, run-length encoded by Fabric Kit.
import world from './world.json';

export const radians = Math.PI / 180;
const turn = 2 * Math.PI;
export const rippleDuration = 1.9;

export type View = {
  width: number;
  height: number;
  radius: number;
  x: number;
  y: number;
  tilt: number;
};

export type Frame = {
  longitude: number;
  latitude: number;
  country: string;
  highlight: number;
  ripple: number;
};

// The grid uses one-based region IDs, with zero reserved for water.
// Group the dots once so the animation only needs a single ID comparison.
const chinaId = world.codes.indexOf('CN') + 1;
const highlightIds = [0, ...world.codes.map((code, index) =>
  ['HK', 'MO', 'TW'].includes(code) ? chinaId : index + 1,
)];

function readMap() {
  const data = atob(world.grid);
  const cells = new Uint8Array(720 * 360);
  let offset = 0;
  for (let i = 0; i < data.length; i += 2) {
    const end = offset + data.charCodeAt(i + 1);
    cells.fill(highlightIds[data.charCodeAt(i)], offset, end);
    offset = end;
  }
  return cells;
}

const cells = readMap();

// A Bayer threshold sticks to each point as the lighting changes.
function threshold(x: number, y: number) {
  let value = 0;
  for (let i = 0; i < 3; i++) {
    value = value * 4 + (((x ^ y) >> i & 1) * 2 + (y >> i & 1));
  }
  return (value + 0.5) / 64;
}

// Equal-area Fibonacci sampling keeps the poles as fine as the equator.
function sampleSphere(count: number) {
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const z = new Float32Array(count);
  const light = new Float32Array(count);
  const land = new Uint8Array(count);
  const rows = Math.round(Math.sqrt(count));
  const angle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const north = 1 - (2 * i + 1) / count;
    const horizontal = Math.sqrt(1 - north * north);
    const longitude = i * angle % turn;
    const u = (longitude / turn + 0.5) % 1;
    const v = 0.5 - Math.asin(north) / Math.PI;
    x[i] = Math.sin(longitude) * horizontal;
    y[i] = north;
    z[i] = Math.cos(longitude) * horizontal;
    light[i] = threshold(Math.floor(u * rows * 2), Math.floor(v * rows));
    land[i] = cells[Math.floor(v * 360) * 720 + Math.floor(u * 720)];
  }
  return { x, y, z, light, land };
}

function ring(age: number, delay: number, strength: number) {
  const t = (age - delay) / (rippleDuration - delay);
  if (t <= 0 || t >= 1) return;
  return {
    distance: 1.9 * (1 - (1 - t) ** 1.7),
    strength: strength * (1 - t) ** 1.4 * Math.min(1, 8 * t),
    width: 0.09 + 0.12 * t,
  };
}

function color(value: string) {
  const hex = parseInt(value.trim().slice(1), 16);
  return [hex >> 16, (hex >> 8) & 255, hex & 255];
}

// Rasterize into one reusable buffer. A single large path of thousands of arcs
// is especially expensive when canvas acceleration is unavailable.
export function createSurface(canvas: HTMLCanvasElement, view: View) {
  const context = canvas.getContext('2d');
  if (!context || !view.width || !view.height) return () => {};
  const { radius, tilt } = view;
  const width = Math.min(view.width, 2 * radius + 12);
  const height = Math.min(view.height, view.y + radius + 6);
  const scale = Math.min(Math.max(1, window.devicePixelRatio), 2, 2000 / width);
  const w = canvas.width = Math.round(width * scale);
  const h = canvas.height = Math.round(height * scale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.left = `${view.x - width / 2}px`;
  const image = context.createImageData(w, h);
  const pixels = image.data;
  const count = Math.min(200000, Math.round(4 * Math.PI * radius * radius / 13));
  const dots = sampleSphere(count);
  const dotSize = 0.235 * radius * scale * Math.sqrt(4 * Math.PI / count);
  const style = getComputedStyle(canvas);
  const ink = color(style.getPropertyValue('--text-h'));
  const accent = color(style.getPropertyValue('--accent'));
  const tipY = Math.sin(tilt);
  const tipZ = Math.cos(tilt);

  function plot(cx: number, cy: number, size: number, rgb: number[], opacity: number) {
    const edge = (size + 0.5) ** 2;
    const right = Math.min(w - 1, cx + size + 0.5);
    const bottom = Math.min(h - 1, cy + size + 0.5);
    for (let y = Math.max(0, Math.ceil(cy - size - 0.5)); y <= bottom; y++) {
      const row = edge - (cy - y) ** 2;
      for (let x = Math.max(0, Math.ceil(cx - size - 0.5)); x <= right; x++) {
        const alpha = opacity * Math.min(1, (row - (cx - x) ** 2) / (2 * size));
        const index = (y * w + x) * 4;
        if (alpha <= pixels[index + 3]) continue;
        pixels[index] = rgb[0];
        pixels[index + 1] = rgb[1];
        pixels[index + 2] = rgb[2];
        pixels[index + 3] = alpha;
      }
    }
  }

  return ({ longitude, latitude, country, highlight, ripple }: Frame) => {
    const east = Math.sin(longitude), front = Math.cos(longitude);
    const north = Math.sin(latitude - tilt), level = Math.cos(latitude - tilt);
    const selected = highlightIds[world.codes.indexOf(country) + 1];
    const tint = ink.map((v, i) => v + (accent[i] - v) * highlight);
    const rings = [ring(ripple, 0, 1), ring(ripple, 0.28, 0.55)].filter(r => r !== undefined);
    const size = radius * scale;
    const centerY = view.y * scale;
    pixels.fill(0);

    for (let i = 0; i < count; i++) {
      const depth = dots.z[i] * front + dots.x[i] * east;
      const z = dots.y[i] * north + depth * level;
      if (z < 0.03) continue;
      let y = dots.y[i] * level - depth * north;
      if (centerY - size * y > h + 5) continue;
      let x = dots.x[i] * front - dots.z[i] * east;
      let light = -0.42 * x + 0.5 * y + 0.76 * z;
      let crest = 0;

      // Two travelling creases bunch and tilt the dots around the landing site.
      if (rings.length) {
        const distance = Math.acos(Math.min(1, y * tipY + z * tipZ));
        for (const wave of rings) {
          const d = (distance - wave.distance) / wave.width;
          if (Math.abs(d) > 3) continue;
          const dy = y - tipY;
          const length = Math.sqrt(x * x + dy * dy) || 1;
          const bump = wave.strength * Math.exp(-d * d);
          const pull = -0.35 * d * bump * wave.width / length;
          x += x * pull + x * bump * 0.05;
          y += dy * pull + y * bump * 0.05;
          const change = (y - tipY - 0.84 * x) * d * bump / length;
          light += change;
          crest = Math.max(crest, change);
        }
      }

      light = (0.16 + 0.95 * Math.max(0, light)) * (0.5 + 0.5 * Math.sqrt(z));
      const threshold = dots.light[i];
      const land = dots.land[i];
      const px = w / 2 + x * size;
      const py = centerY - y * size;
      if (!land) {
        if (crest * 2.2 > threshold) plot(px, py, dotSize, ink, 140);
        else if (light * 0.5 > threshold) plot(px, py, dotSize, ink, 40);
      } else if (land === selected && highlight > 0.01) {
        const lit = light + 0.6 * highlight > threshold;
        plot(px, py, dotSize * (1 + 0.42 * highlight), tint, lit ? 255 : 125);
      } else {
        plot(px, py, dotSize, ink, light > threshold ? 225 : 48);
      }
    }
    context.putImageData(image, 0, 0);
  };
}
