import { ink } from './layout';
import { compose, duration, morph, phaseAt, smooth } from './motion';

const mono = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

// Rasterize the alphabet once per layout. Scaling tiles avoids hundreds of
// font changes per frame as individual characters move towards the camera.
function atlas() {
  const colors = Object.values(ink);
  const tile = 40;
  const sheet = document.createElement('canvas');
  sheet.width = 95 * tile;
  sheet.height = colors.length * tile;
  const pen = sheet.getContext('2d')!;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const rows = new Map<string, number>();
  colors.forEach((color, row) => {
    rows.set(color, row * tile);
    pen.fillStyle = color;
    pen.font = (row < 2 ? '500 ' : '700 ') + '32px ' + mono;
    for (let i = 0; i < 95; i++) {
      pen.fillText(String.fromCharCode(32 + i), (i + .5) * tile, (row + .5) * tile);
    }
  });
  return { sheet, rows, tile };
}

export function renderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const { sheet, rows, tile } = atlas();
  const width = Math.max(390, canvas.clientWidth);
  const height = Math.round(canvas.clientHeight * width / canvas.clientWidth);
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.imageSmoothingQuality = 'medium';
  const scenes = compose(width, height);
  const bodySize = scenes[0].sheet.size;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '500 ' + bodySize + 'px ' + mono;

  function paint(char: string, x: number, y: number, size: number, color: string, alpha: number) {
    ctx.globalAlpha = alpha;
    // Keep the paragraph at native resolution until each word lifts.
    if (size === bodySize) {
      ctx.fillStyle = color;
      ctx.fillText(char, x, y);
      return;
    }
    const stamp = size * tile / 32;
    ctx.drawImage(sheet, (char.charCodeAt(0) - 32) * tile, rows.get(color)!, tile, tile,
      x - stamp / 2, y - stamp / 2, stamp, stamp);
  }

  // Five turns of tiny type pass behind the ticker and across its face.
  function ring(center: number, alpha: number, elapsed: number) {
    const turn = 2 * Math.PI;
    for (let i = 0; i < 220; i++) {
      const level = i / 220;
      const angle = (level * 5 + elapsed * 3 / duration) * turn;
      const x = Math.cos(angle) * width * (.31 + .12 * level);
      const depth = Math.sin(angle);
      const y = center + depth * center * (.15 + .32 * level) - x * .18;
      if (depth < 0 && Math.abs(x) < width * .262) continue;
      paint(i % 4 === 0 ? '1' : i % 3 === 0 ? '0' : '.', width / 2 + x, y,
        9 + 2 * depth, i % 5 ? ink.orange : ink.graphite, (.68 + .28 * depth) * alpha);
    }
  }

  // Nothing changes during a completed chart. Skip those frames entirely.
  let held = -1;
  return (elapsed: number) => {
    const { index, progress, returning } = phaseAt(elapsed);
    if (progress === 1 && held === index) return;
    held = progress === 1 ? index : -1;
    const scene = scenes[index];
    const report = returning ? scenes[(index + 1) % scenes.length] : scene;
    ctx.clearRect(0, 0, width, height);
    const amount = smooth((progress - .72) / .28);
    if (amount) {
      const { candles, bodyWidth } = scene.plot;
      for (const { x, y, h, color, peak, foot } of candles) {
        // Reinforce the ASCII stems and bodies at small display sizes.
        ctx.fillStyle = color;
        ctx.globalAlpha = amount * .6;
        ctx.fillRect(x - .5, peak, 1, y - peak);
        ctx.fillRect(x - .5, y + h, 1, foot - y - h);
        ctx.globalAlpha = amount * .15;
        ctx.fillRect(x - bodyWidth / 2, y, bodyWidth, h);
      }
    }
    if (progress === 0 || progress === 1) {
      const still = progress === 0 ? report.sheet.letters : scene.plot.cells;
      for (const glyph of still) paint(glyph.char, glyph.x, glyph.y, glyph.size, glyph.color, 1);
    } else {
      morph(returning ? scene.scatter : scene.gather, width, height, progress, returning, paint);
    }
    if (progress < .31) ring(report.sheet.center, 1 - smooth(progress / .31), elapsed);
  };
}
