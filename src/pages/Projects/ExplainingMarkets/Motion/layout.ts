import type { Report } from './reports.ts';

export const ink = { text: '#38424a', number: '#c74514', graphite: '#26323a', orange: '#f25b25' };

export type Glyph = {
  char: string;
  x: number;
  y: number;
  size: number;
  color: string;
  word: number;
};

// Seven rows of a five-column dot matrix, most significant bit on the left.
const matrix: Record<string, number[]> = {
  N: [17, 25, 25, 21, 19, 19, 17], L: [16, 16, 16, 16, 16, 16, 31],
  R: [30, 17, 17, 30, 20, 18, 17], A: [14, 17, 17, 31, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  B: [30, 17, 17, 30, 17, 17, 30], Y: [17, 17, 10, 4, 4, 4, 4],
  M: [17, 27, 21, 21, 17, 17, 17],
};

// Fill each lit square with a group of small upright characters.
function ticker(out: Glyph[], symbol: string, width: number, cy: number) {
  const step = Math.min(width * .031, cy * .2);
  const cols = step > 13 ? 3 : 2;
  const rows = cols === 3 ? 2 : 1;
  for (let i = 0; i < symbol.length; i++) {
    matrix[symbol[i]].forEach((bits, row) => {
      for (let col = 0; col < 5; col++) {
        if (!(bits & (16 >> col))) continue;
        const x = width / 2 + (6 * (i - 1) + col - 2) * step;
        const y = cy + (row - 3) * step;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            out.push({
              char: '0#8%01@8'[(r * cols + c + row + col) % 8],
              x: x + ((c + .5) / cols - .5) * step,
              y: y + ((r + .5) / rows - .5) * step,
              size: step * 1.72 / cols, word: x, color: ink.graphite,
            });
          }
        }
      }
    });
  }
}

function linesFor(text: string, columns: number) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const index = lines.length - 1;
    const line = lines[index] ? lines[index] + ' ' + word : word;
    if (line.length > columns) lines.push(word);
    else lines[index] = line;
  }
  // Keep a short final figure or a unit with the words that introduce it.
  const last = lines.length - 1;
  if (last > 0 && lines[last].length < columns * .35) {
    const words = (lines[last - 1] + ' ' + lines[last]).split(' ');
    const middle = Math.ceil(words.length / 2);
    const first = words.slice(0, middle).join(' ');
    const second = words.slice(middle).join(' ');
    if (Math.max(first.length, second.length) <= columns) {
      lines[last - 1] = first;
      lines[last] = second;
    }
  }
  return lines;
}

export function release(report: Report, width: number, height: number) {
  const letters: Glyph[] = [];
  const inset = Math.round(width * .062);
  const span = width - 2 * inset;
  const size = Math.min(16, 10 + width / 100);
  const advance = size * .602;
  const leading = size * 1.5;
  const paragraphs = report.paragraphs.map(text => linesFor(text, Math.floor(span / advance)));
  const lineCount = paragraphs.flat().length;
  const firstLine = height * .885 - (lineCount - .35) * leading;
  let y = firstLine;
  for (const lines of paragraphs) {
    for (const line of lines) {
      let x = inset + advance / 2;
      for (const word of line.split(' ')) {
        const color = /[0-9]/.test(word) ? ink.number : ink.text;
        const center = x + (word.length - 1) * advance / 2;
        for (const char of word) {
          letters.push({ char, x, y, size, color, word: center });
          x += advance;
        }
        x += advance;
      }
      y += leading;
    }
    y += leading * .65;
  }

  const center = (firstLine - leading) / 2;
  ticker(letters, report.ticker, width, center);
  return { letters, center, size };
}

export function chart(report: Report, width: number, height: number) {
  const prices = report.prices;
  const left = width * .03;
  const right = width - left;
  const step = (right - left) / (prices.length - 1);
  const top = height * .09;
  const bottom = height - top;
  const low = Math.min(...prices) - 46;
  const high = Math.max(...prices) + 46;
  const scale = (cents: number) => bottom - (bottom - top) * (cents - low) / (high - low);
  const cells: Glyph[] = [];
  const columns = width > 510 ? 3 : 2;
  const bodyWidth = step * .728;
  const size = bodyWidth / columns / .602;
  const candles = prices.slice(1).map((close, i) => {
    const open = prices[i];
    const x = left + step * (i + .5);
    const color = close > open ? ink.graphite : ink.orange;
    const y = scale(Math.max(close, open));
    const h = Math.abs(scale(close) - scale(open));
    const rows = Math.max(1, Math.round(h / (size * .85)));
    for (let row = 0; row < rows; row++) {
      for (let c = 0; c < columns; c++) {
        cells.push({
          char: '', x: x + (c - (columns - 1) / 2) * bodyWidth / columns,
          y: y + (row + .5) * h / rows, size: Math.min(size, h / rows * 1.33), color, word: x,
        });
      }
    }
    const peak = scale(Math.max(open, close) + 10 + (i * 17 % 33));
    const foot = scale(Math.min(open, close) - 11 - (i * 23 % 29));
    for (const [a, b] of [[peak, y], [y + h, foot]]) {
      const count = Math.max(1, Math.round((b - a) / 8));
      for (let k = 0; k < count; k++) {
        cells.push({ char: '|', x, y: a + (k + .5) * (b - a) / count, size: (b - a) / count, color, word: x });
      }
    }
    return { x, y, h, color, peak, foot };
  });
  return { cells, candles, bodyWidth };
}
