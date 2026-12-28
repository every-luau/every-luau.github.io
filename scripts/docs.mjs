// Copies the handwritten pages of each project from the `docs` folder of its repository into
// content/docs, where the site reads them. scripts/generate.mjs does it too. The pages of the game
// framework are not copied: they are written in content/docs/game-framework.
//
//   node scripts/docs.mjs [folder of the repositories, `..` by default]
//   node scripts/docs.mjs --dev   # also runs `next dev`, and copies the pages again when they change
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projects = ['libraries', 'studio-elements', 'plugin-framework'];
const docsRoot = path.resolve(import.meta.dirname, '../content/docs');

// What scripts/generate.mjs writes is in folders between parentheses, everything else is a copy.
const isGenerated = (name) => name.startsWith('(');

function copyProject(root, project) {
  const from = path.join(root, project, 'docs');
  const to = path.join(docsRoot, project);
  if (!fs.existsSync(from)) throw new Error(`no docs folder at ${from}`);

  const files = fs
    .readdirSync(from, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(from, path.join(entry.parentPath, entry.name)));

  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(to)) {
    if (!isGenerated(name)) fs.rmSync(path.join(to, name), { recursive: true });
  }
  for (const file of files) {
    const target = path.join(to, file);
    let content = fs.readFileSync(path.join(from, file));
    if (file.endsWith('.mdx')) {
      // The page links to its file on GitHub, where it can be edited.
      const url = `https://github.com/every-luau/${project}/blob/main/docs/${file.replaceAll('\\', '/')}`;
      content = content.toString().replace(/^---\r?\n/, (line) => `${line}source: ${JSON.stringify(url)}\n`);
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}

export function copyDocs(root) {
  for (const project of projects) copyProject(root, project);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const root = path.resolve(args.find((arg) => !arg.startsWith('--')) ?? '..');
  copyDocs(root);

  if (args.includes('--dev')) {
    for (const project of projects) {
      let timer;
      fs.watch(path.join(root, project, 'docs'), { recursive: true }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => copyProject(root, project), 100);
      });
    }
    const next = path.resolve(import.meta.dirname, '../node_modules/next/dist/bin/next');
    spawn(process.execPath, [next, 'dev'], { stdio: 'inherit' }).on('exit', (code) => process.exit(code ?? 0));
  }
}
