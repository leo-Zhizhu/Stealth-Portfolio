// The centre lines steer the colonies. Only their individual spore trails are painted.
type Point = { x: number; y: number };
type Path = (t: number) => Point;
type Strand = {
  points: Point[];
  start: number;
  duration: number;
  color: string;
  alpha: number;
  radius: number;
  weight: number;
};

const { sin, cos, PI } = Math;
const silver = ['#fffdf6', '#f6f3f1', '#e9e7e6', '#d0cbcc', '#aaa6a9', '#827d82'];
const scarlet = ['#ff5448', '#ff3d35', '#df312f', '#ae2628', '#91262b', '#6b1f24'];

function line(x: number, y: number, dx: number, dy: number): Path {
  return t => ({ x: x + dx * t, y: y + dy * t });
}

function frame(path: Path, t: number) {
  const a = path(t - 0.001);
  const b = path(t + 0.001);
  return { ...path(t), angle: Math.atan2(b.y - a.y, b.x - a.x) };
}

function offset(p: Point, angle: number, d: number) {
  return { x: p.x + cos(angle) * d, y: p.y + sin(angle) * d };
}

export function grow(seed: number, corner = false) {
  const strands: Strand[] = [];
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const between = (a: number, b: number) => a + random() * (b - a);

  // Neighbouring threads share a bend, then divide into increasingly fine forks.
  function strand(path: Path, length: number, start: number, duration: number, red: boolean, size: number) {
    const palette = red ? scarlet : silver;
    const color = palette[Math.floor(random() * palette.length)];
    const count = Math.ceil(length / between(1.25, 2.35));
    const phase = between(0, PI * 2);
    const points = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const { x, y } = path(t);
      points.push({
        x: x + 0.84 * sin(i * 0.56 + phase) + between(-0.42, 0.42),
        y: y + 0.84 * cos(i * 0.49 + phase) + between(-0.42, 0.42),
      });
    }
    strands.push({
      points, color, start, duration,
      alpha: between(0.42, 1),
      radius: size * between(0.5, 1.33),
      weight: between(0.39, 0.87),
    });
  }

  function fan(p: Point, heading: number, length: number, birth: number, red: boolean) {
    const turn = between(-0.66, 0.66);
    const count = between(6, 14);
    for (let i = 0; i < count; i++) {
      const spread = between(-0.65, 0.65);
      const reach = length * between(0.64, 1.16);
      const drift = between(-2.8, 2.8);
      const path = (t: number) => {
        const a = heading + turn * sin(PI * t) * 0.67 + spread * t;
        return offset(p, a, reach * t + drift * sin(t * 7));
      };
      const delay = between(0, 0.21);
      const size = random() < 0.27 ? between(0.3, 1.2) : between(1.65, 3.95);
      strand(path, reach, birth + delay, reach / between(50, 88), red, size);
    }
  }

  function colony(path: Path, length: number, start: number, duration: number, accents: number[]) {
    const hot = (t: number) => accents.some(a => Math.abs(t - a) * length < 22);
    // A loose bundle down the middle, with several streams veering in and out.
    for (let i = 0; i < 7; i++) {
      const phase = between(0, 2 * PI);
      const bias = between(-13, 13);
      for (let j = 0; j < 6; j++) {
        const drift = between(-6, 6);
        const end = between(0.94, 1.05);
        strand(t => {
          const s = t * end;
          const p = frame(path, s);
          const curl = sin(s * length / 23 + phase) * 7 + cos(s * length / 11 + phase) * 3;
          return offset(p, p.angle + PI / 2, (bias + curl + drift * sin(s * 16)) * Math.min(1, 0.3 + s * 10));
        }, length, start + between(0, 0.23), duration * between(0.91, 1.13), random() < 0.022, between(1, 3.4));
      }
    }
    for (const side of [-1, 1]) {
      for (let d = 0; d < length; d += between(9, 17)) {
        const t = d / length;
        const p = frame(path, t);
        const normal = p.angle + side * PI / 2;
        const heading = p.angle + side * between(0.36, 1.68);
        const red = random() < (hot(t) ? 0.56 : 0.025);
        fan(offset(p, normal, between(0, 9)), heading, between(20, 44), start + t * duration, red);
      }
      // A few longer, almost transparent exploratory threads beyond the front.
      for (let d = 0; d < length; d += between(3, 8)) {
        const t = d / length;
        const p = frame(path, t);
        const a = p.angle + side * between(0.4, 1.6);
        const reach = between(33, 65);
        const bend = between(-0.45, 0.45);
        strand(u => offset(p, a + bend * sin(u * PI), reach * u), reach,
          start + duration * t, reach / 66, random() < 0.08, between(0.26, 1.45));
      }
    }
  }

  if (corner) {
    // A quarter of a spreading colony, seen at a larger scale in opposite corners.
    const root = { x: 0, y: 0 };
    for (let i = 0; i <= 16; i++) {
      const angle = i * PI / 32;
      const reach = between(128, 184) + 55 * cos(8 * angle);
      const wave = between(-0.3, 0.3);
      const red = random() < 0.22;
      for (let j = 0; j < 23; j++) {
        const length = reach * between(0.79, 1.12);
        const split = between(-0.18, 0.18);
        const phase = between(0, 2 * PI);
        strand(t => {
          const fork = split * t + wave * sin(t * PI) + 0.035 * sin(t * 10 + phase);
          return offset(root, angle + fork, t * length);
        }, length, between(0, 0.35), length / between(68, 85), red, between(1.4, 4.2));
      }
      fan(offset(root, angle, reach * 0.75), angle, reach * 0.3, reach / 96, red);
    }
  } else {
    // The left 4 starts at the elbow. The right one starts at the top of its stem.
    colony(line(52, 256, 151, -202), 252, 0, 2.54, [0.64]);
    colony(line(52, 256, 244, 0), 244, 0, 2.24, [0.17]);
    colony(line(237, 256, 0, -101), 101, 1.65, 1.15, []);
    colony(line(237, 256, 0, 101), 101, 1.65, 1.24, [0.84]);
    colony(line(889, 155, 0, 202), 202, 0.1, 1.84, [0.4]);
    colony(line(889, 256, 59, 0), 59, 0.94, 0.6, []);
    colony(line(889, 256, -185, 0), 185, 0.94, 1.08, [0.65]);
    colony(line(704, 256, 151, -202), 252, 1.98, 1.55, [0.83]);
    for (const origin of [PI * 0.72, -PI * 0.28]) {
      for (const side of [-1, 1]) {
        colony(t => {
          const a = origin + side * t * PI / 2;
          return { x: 500 + 107 * cos(a), y: 205 + 154 * sin(a) };
        }, 208, 0.52, 2.52, side === 1 ? [0.2] : [0.72]);
      }
    }
  }
  return strands;
}

function dot(ctx: CanvasRenderingContext2D, p: Point, r: number) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, 2 * PI);
  ctx.fill();
}

function spore(ctx: CanvasRenderingContext2D, s: Strand, p: Point, size: number) {
  ctx.fillStyle = s.color;
  const radius = s.radius * size;
  ctx.globalAlpha = s.alpha * 0.043;
  dot(ctx, p, radius * 1.84);
  ctx.globalAlpha = s.alpha * 0.14;
  dot(ctx, p, radius * 1.2);
  ctx.globalAlpha = s.alpha;
  dot(ctx, p, radius);
}

// Deposit each trail just once on the lower canvas. Only moving tips need repainting.
export function paint(strands: Strand[], trails: CanvasRenderingContext2D, tips: CanvasRenderingContext2D) {
  const drawn = new Uint16Array(strands.length);
  return (seconds: number) => {
    tips.save();
    tips.resetTransform();
    tips.clearRect(0, 0, tips.canvas.width, tips.canvas.height);
    tips.restore();
    let active = false;
    for (const [i, s] of strands.entries()) {
      const last = s.points.length - 1;
      if (drawn[i] > last) continue;
      const progress = (seconds - s.start) / s.duration;
      if (progress < 1) active = true;
      if (progress <= 0) continue;
      const head = Math.min(1, progress) * last;
      const end = Math.floor(head);
      if (drawn[i] <= end) {
        trails.fillStyle = s.color;
        trails.globalAlpha = s.alpha * 0.76;
        for (let k = drawn[i]; k <= end; k++) dot(trails, s.points[k], s.weight);
        drawn[i] = end + 1;
      }
      const p = s.points[end];
      if (end === last) {
        spore(trails, s, p, 1);
      } else {
        const q = s.points[end + 1];
        const frac = head - end;
        spore(tips, s, { x: p.x + (q.x - p.x) * frac, y: p.y + (q.y - p.y) * frac },
          Math.min(1, progress * 7) * (1 + 0.3 * sin(progress * PI)));
      }
    }
    return active;
  };
}
