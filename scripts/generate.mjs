// Generates the docs of every published library into content/docs/libraries/(packages)/<slug>, and
// the API of Studio Elements and of the plugin framework into content/docs/<project>/(<section>). The handwritten pages
// around them are copied from the `docs` folder of each project, see scripts/docs.mjs.
//
//   node scripts/generate.mjs [librariesDir] [--all]
//
// librariesDir holds one folder per library, each with its own fumablox.toml.
// CI clones the libraries repository and points it at libraries/src; locally, point it at ../libraries/src.
// A library is listed once its gitRepoUrl is a public GitHub repository and it documents
// something; --all lists unpublished ones too, to preview them locally. Versions come from
// ember. Set GH_TOKEN to avoid GitHub's rate limit.
//
// They are read from the `studio-elements` and `plugin-framework` folders next to the libraries
// repository, which is where both CI and the local workspace have them.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parse } from 'smol-toml';
import { writeApiPages } from './api.mjs';
import { copyDocs } from './docs.mjs';

const fumablox = path.resolve(import.meta.dirname, '../node_modules/@metricsrb/fumablox/dist/cli.js');
const args = process.argv.slice(2);
const includeUnpublished = args.includes('--all');
const librariesDir = path.resolve(args.find((arg) => !arg.startsWith('--')) ?? 'libraries');
const docsRoot = path.resolve('content/docs');
const outRoot = path.join(docsRoot, 'libraries/(packages)');
const workspace = path.resolve(librariesDir, '../..');

if (!fs.existsSync(librariesDir)) {
  console.error(`✗ no libraries directory at ${librariesDir}`);
  process.exit(1);
}

copyDocs(workspace);
fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(outRoot, { recursive: true });

const slugify = (name) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .toLowerCase();

const readToml = (file) => (fs.existsSync(file) ? parse(fs.readFileSync(file, 'utf8')) : undefined);

const compareVersions = (a, b) => {
  const pa = a.split(/[.+-]/).map(Number);
  const pb = b.split(/[.+-]/).map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
};

const latest = (versions) => versions.filter(Boolean).sort(compareVersions).at(-1);

async function fetchJson(url, headers = {}) {
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
    return response.ok ? await response.json() : undefined;
  } catch (error) {
    console.warn(`! ${url}: ${error.message}`);
    return undefined;
  }
}

// Each registry: the package as the library's manifest declares it, and how to find the latest
// version published.
const registries = {
  ember: {
    manifest: (dir) => readToml(path.join(dir, 'ember.toml'))?.package,
    version: async (name) => {
      const data = await fetchJson(`https://api.luaupm.com/v1/packages/${name}`);
      return latest(Object.values(data?.versions ?? {}).map((v) => v.version));
    },
    url: (name) => `https://luaupm.com/package?name=${encodeURIComponent(name)}`,
    dependency: (alias, name, version) => `${alias} = { name = "${name}", version = "^${version}" }`,
  },
};

// Every registry the library has a manifest for, with the latest published version when there
// is one (`published`) and the manifest's version otherwise.
async function findPackages(dir) {
  const packages = {};
  for (const [registry, { manifest, version, url }] of Object.entries(registries)) {
    const { name, version: declared } = manifest(dir) ?? {};
    if (!name) continue;
    const published = await version(name);
    packages[registry] = { name, version: published ?? declared, published: Boolean(published), url: url(name) };
  }
  return packages;
}

const githubToken = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN;
const githubApi = (route) =>
  fetchJson(`https://api.github.com/${route}`, githubToken ? { Authorization: `Bearer ${githubToken}` } : {});
const repoPath = (repository) => repository?.match(/github\.com\/([^/]+\/[^/.]+)/)?.[1];

// Asked once per repository: the libraries share the monorepo, and one call each ran into the rate
// limit of GitHub, which silently left the last ones out of the docs.
const onGitHub = new Map();

async function isOnGitHub(repository) {
  const name = repoPath(repository);
  if (!name) return false;
  if (!onGitHub.has(name)) {
    const repo = await githubApi(`repos/${name}`);
    onGitHub.set(name, Boolean(repo && !repo.private && !repo.archived));
  }
  return onGitHub.get(name);
}

// When each source file last changed: its latest commit on GitHub, or in the local clone when
// the API has nothing (a shallow clone only knows its last commit).
async function lastModified(repository, prefix, dir, files) {
  const dates = new Map();
  for (const file of files) {
    const commits = repoPath(repository)
      ? await githubApi(`repos/${repoPath(repository)}/commits?path=${encodeURIComponent(prefix + file)}&per_page=1`)
      : undefined;
    let date = Array.isArray(commits) ? commits[0]?.commit?.committer?.date : undefined;
    if (!date) {
      try {
        date = execFileSync('git', ['log', '-1', '--format=%cI', '--', file], { cwd: dir, encoding: 'utf8' }).trim();
      } catch {
        // Not a git checkout.
      }
    }
    if (date) dates.set(file, date);
  }
  return dates;
}

// Where the library sits in its git checkout, like `src/Signal/` in the libraries repository; empty when
// it is the root of its repository or not a git checkout.
function repoPrefix(dir) {
  try {
    return execFileSync('git', ['rev-parse', '--show-prefix'], { cwd: dir, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

// The library's folder on GitHub: its repository, or its folder inside the monorepo.
function folderUrl(repository, branch, prefix) {
  if (!repository || !prefix) return repository;
  const repo = repository.replace(/\.git$/, '').replace(/\/$/, '');
  return `${repo}/tree/${branch}/${prefix.replace(/\/$/, '')}`;
}

// The library's examples/*.luau, one accordion each at the bottom of its first page. The comment at
// the top of each file becomes its description; `--!` directives are left out.
function examples(dir) {
  const folder = path.join(dir, 'examples');
  if (!fs.existsSync(folder)) return [];
  const files = fs
    .readdirSync(folder)
    .filter((file) => /\.luau?$/.test(file))
    .sort();
  if (files.length === 0) return [];

  return [
    '## Examples',
    '',
    '<Accordions type="multiple">',
    ...files.flatMap((file) => {
      const lines = fs.readFileSync(path.join(folder, file), 'utf8').split(/\r?\n/);
      let start = 0;
      while (start < lines.length && lines[start].startsWith('--!')) start++;
      const comment = [];
      while (start < lines.length && /^--(?!\[)/.test(lines[start])) comment.push(lines[start++].replace(/^--\s?/, ''));
      while (start < lines.length && lines[start].trim() === '') start++;
      const code = lines.slice(start).join('\n').trimEnd();
      const description = comment.join(' ').trim().replace(/[{}<]/g, (c) => `\\${c}`);

      const name = file.replace(/\.luau?$/, '');
      return [
        `<Accordion title=${JSON.stringify(name)} id=${JSON.stringify(`example-${name}`)}>`,
        '',
        ...(description ? [description, ''] : []),
        `\`\`\`lua title=${JSON.stringify(file)}`,
        code,
        '```',
        '',
        '</Accordion>',
      ];
    }),
    '</Accordions>',
    '',
  ];
}

// The top of a library's first page: how to install it with each package manager or as a model
// file from its releases.
function installIntro(title, repository, packages) {
  const alias = title.replace(/[^A-Za-z0-9_]/g, '');
  const tabs = [
    ...Object.entries(packages).map(([registry, { name, version, published, url }]) => [
      registry,
      [
        `\`\`\`toml title="${registry}.toml"`,
        '[dependencies]',
        registries[registry].dependency(alias, name, version),
        '```',
        '',
        published ? `[\`${name}@${version}\` on ${registry}](${url})` : `Not published to ${registry} yet.`,
      ],
    ]),
    ...(repoPath(repository)
      ? [['native', [`Install from the [Releases page](https://github.com/${repoPath(repository)}/releases).`]]]
      : []),
  ];

  return [
    '## Installation',
    '',
    ...(tabs.length > 0
      ? [
          `<Tabs items={${JSON.stringify(tabs.map(([name]) => name))}}>`,
          ...tabs.flatMap(([name, body]) => [`  <Tab value="${name}">`, '', ...body, '', '  </Tab>']),
          '</Tabs>',
          '',
        ]
      : []),
  ];
}

// What fumablox reads in the code of `dir`. It runs from there, so source paths are relative to it.
function extractApi(dir, slug) {
  const extractPath = path.join(os.tmpdir(), `fumablox-${slug}.json`);
  execFileSync(process.execPath, [fumablox, 'extract', '--config', 'fumablox.toml', '--out', extractPath], {
    cwd: dir,
    stdio: 'inherit',
  });
  const extract = JSON.parse(fs.readFileSync(extractPath, 'utf8'));
  fs.rmSync(extractPath, { force: true });
  return extract;
}

const libraries = fs
  .readdirSync(librariesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => path.join(librariesDir, entry.name))
  .filter((dir) => fs.existsSync(path.join(dir, 'fumablox.toml')))
  .sort();

// Libraries with documented code, by name, so a library mentioning another one (like [Connection]
// in Signal) links to its page here.
const documented = (dir) =>
  fs.existsSync(path.join(dir, 'src')) &&
  fs
    .readdirSync(path.join(dir, 'src'), { recursive: true })
    .some((file) => file.endsWith('.luau') && /@class\b/.test(fs.readFileSync(path.join(dir, 'src', file), 'utf8')));
const pagesOf = Object.fromEntries(
  libraries.filter(documented).map((dir) => [path.basename(dir), `/libraries/${slugify(path.basename(dir))}`]),
);

const list = [];

for (const dir of libraries) {
  const config = parse(fs.readFileSync(path.join(dir, 'fumablox.toml'), 'utf8'));
  const title = config.title ?? path.basename(dir);
  const slug = slugify(path.basename(dir));

  if (!includeUnpublished && !(await isOnGitHub(config.gitRepoUrl))) {
    console.log(`- ${title}: ${config.gitRepoUrl ?? 'no gitRepoUrl'} is not a public GitHub repository, skipped`);
    continue;
  }

  console.log(`> ${title}`);
  const extract = extractApi(dir, slug);

  // Scaffolded libraries of the monorepo have nothing documented until their code lands.
  if (extract.classes.length === 0) {
    console.log(`- ${title}: nothing documented yet, skipped`);
    continue;
  }

  const prefix = repoPrefix(dir);
  const repository = folderUrl(config.gitRepoUrl, config.gitSourceBranch ?? 'main', prefix);
  const packages = await findPackages(dir);
  const intro = installIntro(title, config.gitRepoUrl, packages);
  const sources = [...new Set(extract.classes.map((cls) => cls.source.path.replaceAll('\\', '/')))];
  writeApiPages(extract, { ...config, sourcePrefix: prefix }, {
    dir,
    outRoot: docsRoot,
    slug: `libraries/(packages)/${slug}`,
    title,
    intro,
    outro: examples(dir),
    repository,
    lastModified: await lastModified(config.gitRepoUrl, prefix, dir, sources),
    siblings: Object.fromEntries(Object.entries(pagesOf).filter(([name]) => name !== path.basename(dir))),
  });

  list.push(slug);
}

fs.writeFileSync(
  path.join(outRoot, 'meta.json'),
  JSON.stringify({ title: 'Libraries', pages: list }, null, 2) + '\n',
);

if (list.length === 0) {
  console.warn(`! no library on GitHub with a fumablox.toml in ${librariesDir}`);
}

// The API of a project next to the libraries: one sidebar folder for each of the `[sections]` of its fumablox.toml,
// with a page for each module the section names. The pages around it are written by hand.
async function generateProject(project, addPages) {
  const dir = path.join(workspace, project);
  const root = path.join(docsRoot, project);

  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (entry.isDirectory()) fs.rmSync(path.join(root, entry.name), { recursive: true });
  }
  if (!fs.existsSync(path.join(dir, 'fumablox.toml'))) {
    console.warn(`! no fumablox.toml in ${dir}, its API is left out`);
    return;
  }

  const config = parse(fs.readFileSync(path.join(dir, 'fumablox.toml'), 'utf8'));
  if (!includeUnpublished && !(await isOnGitHub(config.gitRepoUrl))) {
    console.log(`- ${config.title}: ${config.gitRepoUrl} is not a public GitHub repository, skipped`);
    return;
  }

  console.log(`> ${config.title}`);
  const extract = extractApi(dir, project);
  const byName = new Map(extract.classes.map((cls) => [cls.name, cls]));
  const sources = [...new Set(extract.classes.map((cls) => cls.source.path.replaceAll('\\', '/')))];
  // Without the repository, the dates come from the clone, not from one GitHub call per file.
  const dates = await lastModified(undefined, '', dir, sources);
  const siblings = Object.fromEntries(
    Object.values(config.sections)
      .flat()
      .map((name) => [name, `/${project}/${slugify(name)}`]),
  );

  for (const [title, names] of Object.entries(config.sections)) {
    const classes = names.map((name) => {
      const cls = byName.get(name);
      if (!cls) throw new Error(`[sections] in fumablox.toml names ${name}, which is not documented`);
      return cls;
    });
    writeApiPages({ ...extract, classes }, config, {
      dir,
      outRoot: docsRoot,
      slug: `${project}/(${slugify(title)})`,
      title,
      repository: config.gitRepoUrl,
      lastModified: dates,
      siblings: Object.fromEntries(Object.entries(siblings).filter(([name]) => !names.includes(name))),
    });
    nameModules(path.join(root, `(${slugify(title)})`), names);
    addPages?.(path.join(root, `(${slugify(title)})`), names);
  }
}

// A module in a folder, like `traits/init.luau`, is named after its folder: gives it the name of its
// class instead, and its place in the alphabet.
function nameModules(dir, names) {
  for (const name of names) {
    const file = path.join(dir, `${slugify(name)}.mdx`);
    if (!fs.existsSync(file)) continue;
    const page = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, page.replace(/^title: .*$/m, `title: ${JSON.stringify(name)}`));
  }

  const metaFile = path.join(dir, 'meta.json');
  const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  fs.writeFileSync(metaFile, JSON.stringify({ ...meta, pages: meta.pages.sort() }, null, 2) + '\n');
}

// Shows what each component looks like at the top of its page, see scripts/previews.
function addPreviews(dir, names) {
  const sizes = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'previews/sizes.json'), 'utf8'));
  for (const name of names.filter((name) => sizes[name])) {
    const file = path.join(dir, `${slugify(name)}.mdx`);
    const [width, height] = sizes[name];
    const page = fs.readFileSync(file, 'utf8');
    const preview = `<Preview name="${name}" width={${width}} height={${height}} />`;
    fs.writeFileSync(file, page.replace(/^\{\/\* @generated .*$/m, (line) => `${line}\n\n${preview}`));
  }
}

await generateProject('studio-elements', addPreviews);
await generateProject('plugin-framework');
