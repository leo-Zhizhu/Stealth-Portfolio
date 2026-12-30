import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compose, duration, morph, phaseAt } from '../src/pages/Projects/ExplainingMarkets/Motion/motion.ts';
import { reports } from '../src/pages/Projects/ExplainingMarkets/Motion/reports.ts';

test('Orbit loops through distinct reports and returns to its starting frame', () => {
  const reportsSeen = new Set();
  const chartsSeen = new Set();
  for (let ms = 0; ms < duration; ms += 100) {
    const { index, progress } = phaseAt(ms);
    if (progress === 0) reportsSeen.add(index);
    if (progress === 1) chartsSeen.add(index);
  }
  assert.equal(reportsSeen.size, reports.length);
  assert.deepEqual(chartsSeen, reportsSeen);
  assert.deepEqual(phaseAt(duration), phaseAt(0));
});

for (const [width, height] of [[390, 367], [514, 380], [640, 461]]) {
  test(`Orbit keeps the lettering on the canvas and joins each transition at ${width}px`, () => {
    const scenes = compose(width, height);
    function frame(path, progress, returning) {
      const glyphs = [];
      morph(path, width, height, progress, returning, (char, x, y, size, color, alpha) => {
        assert.ok(x > 0 && x < width && y > 0 && y < height);
        assert.ok(size > 0 && alpha > 0 && alpha <= 1);
        assert.match(char, /^[!-~]$/);
        if (progress === 0 || progress === 1) glyphs.push([char, x, y, size, color, alpha].join(' '));
      });
      return glyphs.sort();
    }
    scenes.forEach(({ gather, scatter, plot }, i) => {
      assert.equal(plot.candles.length, 24);
      const next = scenes[(i + 1) % scenes.length];
      assert.deepEqual(frame(gather, 1, false), frame(scatter, 1, true));
      assert.deepEqual(frame(scatter, 0, true), frame(next.gather, 0, false));
      for (let step = 1; step < 20; step++) {
        frame(gather, step / 20, false);
        frame(scatter, step / 20, true);
      }
    });
  });
}
