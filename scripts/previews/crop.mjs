// Cuts the captures of Previews.luau into the previews of the Studio Elements pages.
//
//   node scripts/previews/crop.mjs <capture> <cells.json> [<capture> <cells.json> ...]
//
// To take them again: in Studio, clone the kit into CoreGui, add Previews.luau to the clone as a
// ModuleScript, then call `show(1)`, `show(2)`... until it returns nil. Capture the viewport for
// each page and save the cells it returns as JSON.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp'; // comes with next

// The captures are JPEGs, so the colors around a preview bleed into its edges.
const EDGE = 6;

const root = path.resolve(import.meta.dirname, '../..');
const out = path.join(root, 'public/previews/studio-elements');
const sizesFile = path.join(import.meta.dirname, 'sizes.json');
const sizes = fs.existsSync(sizesFile) ? JSON.parse(fs.readFileSync(sizesFile, 'utf8')) : {};
fs.mkdirSync(out, { recursive: true });

const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 2) {
  for (const { Name, X, Y, Width, Height } of JSON.parse(fs.readFileSync(args[i + 1], 'utf8'))) {
    const [width, height] = [Width - EDGE * 2, Height - EDGE * 2];
    for (const [index, theme] of ['dark', 'light'].entries()) {
      await sharp(args[i])
        .extract({ left: X + index * Width + EDGE, top: Y + EDGE, width, height })
        .webp({ quality: 92 })
        .toFile(path.join(out, `${Name}-${theme}.webp`));
    }
    sizes[Name] = [width, height];
  }
}

const sorted = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(sizesFile, `${JSON.stringify(sorted)}\n`);
console.log(`${Object.keys(sorted).length} previews`);
