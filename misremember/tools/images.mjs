// Converts the raw generated images and baked lightmaps into the WebP files the build inlines.
// Usage: node tools/images.mjs [--sheet]   (--sheet also writes a contact sheet for eyeballing the raw images)
import { readdir, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const raw = join(root, 'assets', 'img', 'raw');
const out = join(root, 'assets', 'img');
const lm = join(root, 'assets', 'lm');
const SMALL = /^(dinner_plate|family_photo|painting)/;

await mkdir(out, { recursive: true });
const files = (await readdir(raw)).filter((f) => f.endsWith('.png')).sort();
// Cut-out figures: keep (or key out) the background, crop to the figure, so the bottom edge is the soles of the shoes.
async function cutout(file, dest) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 128) transparent += 1;
  if (transparent < w * h * 0.1) { // no real alpha: the background is flat green, so key it and pull the spill
    for (let i = 0; i < data.length; i += 4) {
      const spill = data[i + 1] - Math.max(data[i], data[i + 2]);
      data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, 1 - (spill - 24) / 56)));
      if (spill > 0) data[i + 1] = Math.max(data[i], data[i + 2]);
    }
  }
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .resize({ height: 1024, withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 90 }).toFile(dest);
}

for (const f of files) {
  const name = f.replace(/\.png$/, '');
  if (/^(guest|host|attempt)_/.test(name)) { await cutout(join(raw, f), join(out, `${name}.webp`)); continue; }
  const size = SMALL.test(name) ? 640 : 1024;
  await sharp(join(raw, f)).resize(size, size, { fit: 'inside' }).webp({ quality: 82 }).toFile(join(out, `${name}.webp`));
}
for (const f of (await readdir(lm)).filter((x) => x.endsWith('.png'))) {
  await sharp(join(lm, f)).webp({ quality: 92 }).toFile(join(lm, f.replace(/\.png$/, '.webp')));
}
console.log(`${files.length} images converted`);

if (process.argv.includes('--sheet')) {
  const cell = 320;
  const cols = 6;
  const tiles = await Promise.all(files.map(async (f, i) => ({
    input: await sharp(join(raw, f)).resize(cell, cell, { fit: 'contain', background: '#222' }).png().toBuffer(),
    left: (i % cols) * cell, top: Math.floor(i / cols) * cell,
  })));
  await sharp({ create: { width: cols * cell, height: Math.ceil(files.length / cols) * cell, channels: 3, background: '#222' } })
    .composite(tiles).png().toFile(join(root, 'tools', 'blender', 'preview', 'sheet.png'));
}
