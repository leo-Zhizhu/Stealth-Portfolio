// All lengths here are in character cells. Bend the spine, then sample the
// silhouette on a stationary grid so the numbers always read upright.
export type Species = 'whale' | 'tiger' | 'hammerhead';
const bones = 24;

export function makeSpine(angle: number) {
  return Array.from({ length: bones + 1 }, () => ({ x: 0, y: 0, angle, dx: 0, dy: 0 }));
}

export interface Shark {
  species: Species;
  x: number;
  y: number;
  length: number;
  heading: number;
  phase: number;
  burst: number;
  spine: ReturnType<typeof makeSpine>;
}

const glyphs = '0123456789';
const inks = {
  whale: ['49, 70, 87', '171, 208, 226'],
  tiger: ['108, 80, 61', '230, 196, 164'],
  hammerhead: ['73, 67, 84', '205, 195, 223'],
};

// Ten digits at eight ink densities, rasterized once at the display's resolution.
export function makeAtlas(size: number, dark: boolean) {
  const atlas = document.createElement('canvas');
  atlas.width = size * glyphs.length;
  atlas.height = size * 8 * 3;
  const pen = atlas.getContext('2d')!;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = `bold ${size * 0.97}px monospace`;
  Object.values(inks).forEach((palette, row) => {
    const rgb = palette[Number(dark)];
    for (let level = 0; level < 8; level++) {
      const y = (row * 8 + level) * size;
      for (let n = 0; n < glyphs.length; n++) {
        const x = n * size;
        pen.fillStyle = `rgba(${rgb}, ${level * 0.054})`;
        pen.fillRect(x, y, size - 1, size - 1);
        pen.fillStyle = `rgba(${rgb}, ${0.16 + level * 0.118})`;
        pen.fillText(glyphs[n], x + size / 2, y + size / 2);
      }
    }
  });
  return atlas;
}

// Half-widths as fractions of body length, from snout to tail joint.
const profiles = {
  whale:      [0.038, 0.082, 0.092, 0.095, 0.094, 0.089, 0.082, 0.074, 0.065, 0.056, 0.045, 0.035, 0.026, 0.020, 0.015, 0.012],
  tiger:      [0, 0.044, 0.065, 0.078, 0.083, 0.082, 0.077, 0.068, 0.059, 0.050, 0.041, 0.033, 0.024, 0.018, 0.013, 0.011],
  hammerhead: [0.060, 0.079, 0.037, 0.051, 0.059, 0.062, 0.061, 0.055, 0.047, 0.041, 0.034, 0.027, 0.020, 0.016, 0.012, 0.010],
};

function shade(kind: Species, s: number, side: number) {
  const r = Math.abs(side);
  // Swept, forked caudal fin. The upper lobe extends further than the lower.
  if (s >= 0.84) {
    const edge = (s - 0.84) * (side < 0 ? 0.84 : 1.04);
    if (r > edge + 0.014 || r < edge * 1.52 - 0.074 || r > 0.135) return -1;
    return 4.5 - r * 18;
  }
  if (kind === 'hammerhead' && s < 0.11) {
    const rim = 0.012 + r * r * 2.3;
    if (r < 0.157 && s > rim && s < rim + 0.056 - r * 0.12) return r > 0.133 ? 7 : 4;
  }
  const profile = profiles[kind];
  const i = s / 0.84 * (profile.length - 1);
  const k = Math.floor(i);
  const width = profile[k] + (profile[k + 1] - profile[k]) * (i - k);
  if (r > width) {
    // Front and rear paired fins.
    if (s > 0.185 + r * 0.60 + r * r * 1.35 && s < 0.332 + r * 0.25 && r < 0.217) return 4.5 - r * 11;
    if (s > 0.58 + r && s < 0.64 + r * 0.36 && r < 0.078) return 2;
    return -1;
  }
  const flank = width ? r / width : 0;
  if (s > 0.068 && s < 0.094 && flank > 0.64 && kind !== 'hammerhead') return 7;
  let ink = 3.6 + 1.3 * Math.cos(side * 52 + 1.3) - flank * 1.5;
  if (s > 0.32 && s < 0.52 && r < 0.012) ink += 2;
  if (kind === 'whale') {
    // Offset rows of pale spots along the back.
    if (Math.sin(s * 163 + Math.sin(side * 70)) + Math.cos(side * 182) > 1) ink -= 3;
  } else if (kind === 'tiger') {
    if (s > 0.15 && Math.cos(s * 118 - r * 33) > 0.5) ink += 2;
  }
  return ink;
}

export function drawShark(ctx: CanvasRenderingContext2D, atlas: HTMLCanvasElement, shark: Shark, dt: number) {
  const { spine, length, species, phase, burst } = shark;
  const tile = atlas.width / glyphs.length;
  const row = species === 'whale' ? 0 : species === 'tiger' ? 8 : 16;
  const step = length / bones;
  // Propagate turns down the spine. Add a traveling wave that grows at the tail.
  for (let j = 0; j <= bones; j++) {
    const joint = spine[j];
    const t = j / bones;
    const prev = spine[j - 1];
    if (!prev) {
      joint.x = shark.x;
      joint.y = shark.y;
      joint.angle = shark.heading;
    } else {
      joint.x = prev.x - prev.dx * step;
      joint.y = prev.y - prev.dy * step;
      joint.angle += (prev.angle - joint.angle) * Math.min(1, dt * (9 + burst * 12));
    }
    const angle = joint.angle + Math.sin(phase - t * 7.2) * (0.05 + t * t * (0.78 + burst * 0.3));
    joint.dx = Math.cos(angle);
    joint.dy = Math.sin(angle);
  }

  // Only visit cells near each bone. The joint normals divide adjacent strips
  // so the texture stays continuous even when the shark changes direction.
  for (let j = 0; j < bones; j++) {
    const a = spine[j], b = spine[j + 1];
    const margin = length * (j < 3 ? 0.17 : j < 11 ? 0.23 : j >= 20 ? 0.15 : 0.09);
    const x0 = Math.floor(Math.min(a.x, b.x) - margin), x1 = Math.max(a.x, b.x) + margin;
    const y0 = Math.floor(Math.min(a.y, b.y) - margin), y1 = Math.max(a.y, b.y) + margin;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const u = (a.x - x) * a.dx + (a.y - y) * a.dy;
        if (u < 0) continue;
        const v = (x - b.x) * b.dx + (y - b.y) * b.dy;
        if (v <= 0) continue;
        const s = (j + u / (u + v)) / bones;
        const side = ((y - a.y) * a.dx - (x - a.x) * a.dy) / length;
        const value = shade(species, s, side);
        if (value < 0) continue;
        const noise = Math.imul(x * 73 + y * 191, 2654435761) >>> 0;
        const digit = (noise >>> 8) % 10;
        const level = Math.max(0, Math.min(7, Math.round(value + (noise % 5 - 2) * 0.5)));
        ctx.drawImage(atlas, digit * tile, (row + level) * tile, tile, tile, x * tile, y * tile, tile, tile);
      }
    }
  }
}
