import { chart, release, type Glyph } from './layout.ts';
import { reports } from './reports.ts';

const reading = 3700;
const transition = 3200;
const holding = 2500;
const chartStart = reading + transition;
const period = chartStart + holding + transition;
export const duration = period * reports.length;

export function smooth(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

export function phaseAt(elapsed: number) {
  const index = Math.floor(elapsed / period) % reports.length;
  const time = elapsed % period;
  const returning = time >= chartStart + holding;
  const progress = returning ? (period - time) / transition : Math.min(1, Math.max(0, (time - reading) / transition));
  return { index, progress, returning };
}

// Group by word first to keep neighbouring letters together during takeoff.
// Surplus type converges on occupied cells and loses opacity on arrival.
function pair(letters: Glyph[], cells: Glyph[]) {
  const from = [...letters].sort((a, b) => a.word - b.word || a.y - b.y || a.x - b.x);
  const to = [...cells].sort((a, b) => a.word - b.word || a.y - b.y || a.x - b.x);
  const count = Math.max(from.length, to.length);
  return Array.from({ length: count }, (_, i) => {
    const a = Math.floor(i * from.length / count);
    const b = Math.floor(i * to.length / count);
    const src = from[a], dst = to[b];
    if (!dst.char) dst.char = /[a-z0-9]/i.test(src.char) ? src.char : '018#%'[i % 5];
    return {
      src, dst,
      split: a === Math.floor((i - 1) * from.length / count),
      merge: b === Math.floor((i - 1) * to.length / count),
      seed: ((i * 2654435761) >>> 0) / 4294967296,
    };
  });
}

export function compose(width: number, height: number) {
  const pages = reports.map(report => {
    const sheet = release(report, width, height);
    const plot = chart(report, width, height);
    const gather = pair(sheet.letters, plot.cells);
    return { sheet, plot, gather };
  });
  // Both directions share the exact same candle glyphs at the turnaround.
  return pages.map((page, i) => ({
    ...page, scatter: pair(pages[(i + 1) % pages.length].sheet.letters, page.plot.cells),
  }));
}

type Scene = ReturnType<typeof compose>[number];
type Paint = (char: string, x: number, y: number, size: number, color: string, alpha: number) => void;

export function morph(points: Scene['gather'], width: number, height: number,
  progress: number, returning: boolean, paint: Paint) {
  const sign = returning ? -1 : 1;
  for (let i = 0; i < points.length; i++) {
    const { src, dst, split, merge, seed } = points[i];
    // The type settles onto a tilted torus. The near side of each orbit
    // reads larger and darker than the far side.
    const t = smooth((progress - src.y / height * .11) / .89);
    const turn = 2 * Math.PI;
    const theta = (i / points.length + sign * progress * .72) * turn;
    const phi = (i % 5) * turn / 5 + theta * 2 + progress * 3;
    const radius = .34 + .057 * Math.cos(phi);
    const z = Math.sin(theta) * radius;
    const focus = 1 / (1 - z * .58);
    const ringX = Math.cos(theta) * radius * focus;
    const ringY = (z * .55 + .052 * Math.sin(phi)) * focus - ringX * .31;
    const orbit = smooth(t / .34) * smooth((1 - t) / .34);
    const u = smooth((t - .26) / .5);
    const start = (1 - u) * (1 - orbit), end = u * (1 - orbit);
    const x = src.x * start + dst.x * end + width * (.5 + ringX) * orbit;
    const y = src.y * start + dst.y * end + height * (.47 + ringY) * orbit;
    const depth = 1 - orbit * (.16 - z * .87);
    const alpha = (split ? smooth(t / .45) : 1) * (merge ? smooth((1 - t) / .47) : 1);
    if (alpha < .005) continue;
    const char = t > .57 + .26 * seed ? dst.char : src.char;
    const color = t > .32 + .4 * seed ? dst.color : src.color;
    paint(char, x, y, (src.size * (1 - t) + dst.size * t) * depth, color, alpha * Math.min(1, depth));
  }
}
