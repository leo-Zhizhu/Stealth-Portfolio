import { mkdir } from 'node:fs/promises';
import { basename } from 'node:path';
import sharp from 'sharp';

// Keep the originals intact. Vite fingerprints these smaller, display-sized copies.
const previews = [
  ['citymaps/shanghai_japanese_ink', 1600],
  ['citymaps/new_york', 1600],
  ['citymaps/new_york_contrast', 768],
  ['background/banner1', 560],
  ['background/banner2', 560],
  ['competition/FRC cover', 864],
  ['projects/bonsai', 960],
  ['projects/sunlightcity1', 960],
];
const output = 'src/assets/previews';
await mkdir(output, { recursive: true });
await Promise.all(previews.map(([file, width]) =>
  sharp(`src/assets/${file}.webp`)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toFile(`${output}/${basename(file)}.webp`)
));
