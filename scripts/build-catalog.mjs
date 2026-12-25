import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createFeed } from './lib/feed.mjs';
import { resolveInside } from './lib/files.mjs';
import { createLlmsText } from './lib/llms.mjs';
import { CATALOG, git, readJson } from './lib/marketplace.mjs';
import { readPlugin } from './lib/plugin.mjs';
import { readReleases, sortReleases } from './lib/releases.mjs';
import { toPlainText } from './lib/text.mjs';

const TYPES = ['plugin', 'skill', 'agent', 'command', 'hook', 'mcp'];
const GENERATED = ['catalog.json', 'feed.xml', 'llms.txt', 'data', 'content'];

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = readJson(join(repositoryRoot, 'site/site.config.json'));
const { values: options } = parseArgs({
  options: {
    root: { type: 'string', default: repositoryRoot },
    out: { type: 'string', default: join(repositoryRoot, 'site/public') },
  },
});
const out = resolve(options.out);

const repositoryUrl = `https://github.com/${site.repository}`;
const encodePath = (path) => path.split('/').map(encodeURIComponent).join('/');
const links = {
  blob: (path) => `${repositoryUrl}/blob/${site.branch}/${encodePath(path)}`,
  tree: (path) => `${repositoryUrl}/tree/${site.branch}/${encodePath(path)}`,
  content: (plugin, file) => `content/${plugin}/${file}`,
};

function toHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//.test(value) ? value : undefined;
}

function describeExternalSource({ source, repo, url, package: name }) {
  if (source === 'github') return `https://github.com/${repo}`;
  if (source === 'npm') return toHttpUrl(name) ?? `https://www.npmjs.com/package/${name}`;
  if (/^[\w.-]+\/[\w.-]+$/.test(url ?? '')) return `https://github.com/${url}`;
  return toHttpUrl(url);
}

function readDependency(value, names) {
  const { name, version, marketplace } =
    typeof value === 'string'
      ? { name: value.split('@')[0], marketplace: value.split('@')[1] }
      : value;
  return { name, version, marketplace, internal: !marketplace && names.includes(name) };
}

function toPluginFields(entry, manifest) {
  return {
    id: `plugin:${entry.name}`,
    type: 'plugin',
    name: entry.name,
    displayName: entry.displayName ?? manifest.displayName ?? entry.name,
    description: manifest.description ?? entry.description ?? '',
    plugin: entry.name,
    version: manifest.version,
    author: (manifest.author ?? entry.author)?.name,
    keywords: manifest.keywords ?? entry.keywords ?? [],
    license: manifest.license ?? entry.license,
  };
}

function readExternalPlugin(entry) {
  const plugin = {
    ...toPluginFields(entry, {}),
    version: entry.version,
    external: true,
    sourceUrl: describeExternalSource(entry.source),
  };
  return { plugin, artifacts: [], documents: [{ id: plugin.id, text: '' }], files: [], releases: [] };
}

function readLocalPlugin(entry, names) {
  const root = resolveInside(entry.source);
  const manifest = readJson(`${root}/.claude-plugin/plugin.json`);
  const contents = readPlugin(root, { ...manifest, name: entry.name }, links);
  const releases = readReleases(root, entry.name);
  const updated = releases[0]?.date;
  const fields = toPluginFields(entry, manifest);
  const { version, author, keywords } = fields;
  const plugin = {
    ...fields,
    updated,
    compatibility: manifest.engines?.['claude-code'],
    dependencies: (manifest.dependencies ?? []).map((value) => readDependency(value, names)),
    path: root,
    sourceUrl: links.tree(root),
    contentUrl: contents.readme === undefined ? undefined : links.content(entry.name, 'README.md'),
    runsCode: contents.runs.machine.some(({ auto }) => auto),
    runs: contents.runs,
    other: contents.other,
  };
  const others = contents.other.map(({ name }) => name).join(' ');
  const documents = [{ id: plugin.id, text: `${toPlainText(contents.readme ?? '')} ${others}`.trim() }];
  const files = [];
  if (contents.readme !== undefined) files.push([plugin.contentUrl, contents.readme]);
  const artifacts = contents.artifacts.map(({ text, content, ...artifact }) => {
    documents.push({ id: artifact.id, text });
    if (content !== undefined) files.push([artifact.contentUrl, content]);
    return { ...artifact, version, updated, author, keywords };
  });
  return { plugin, artifacts, documents, files, releases };
}

function checkDuplicates(artifacts) {
  const seen = new Map();
  for (const { id, path } of artifacts) {
    if (seen.has(id)) throw new Error(`${path ?? CATALOG}: duplicate id "${id}", also in ${seen.get(id)}`);
    seen.set(id, path ?? CATALOG);
  }
}

function build() {
  const marketplace = readJson(CATALOG);
  if (!Array.isArray(marketplace.plugins)) throw new Error(`${CATALOG}: "plugins" must be an array`);
  const names = marketplace.plugins.map(({ name }) => name);
  const results = marketplace.plugins.map((entry) =>
    typeof entry.source === 'string' ? readLocalPlugin(entry, names) : readExternalPlugin(entry),
  );
  const plugins = results.map(({ plugin }) => plugin);
  const artifacts = results.flatMap((result) => result.artifacts);
  const all = [...plugins, ...artifacts];
  checkDuplicates(all);

  const catalog = {
    schemaVersion: 1,
    commit: git('rev-parse', 'HEAD').trim(),
    marketplace: {
      name: marketplace.name,
      description: marketplace.description,
      owner: marketplace.owner?.name,
      repository: site.repository,
      url: repositoryUrl,
    },
    counts: Object.fromEntries(
      TYPES.map((type) => [type, all.filter((artifact) => artifact.type === type).length]),
    ),
    plugins,
    artifacts,
  };
  const releases = sortReleases(results.flatMap((result) => result.releases));
  const documents = results.flatMap((result) => result.documents);
  const updated = new Date(git('show', '-s', '--format=%cI', 'HEAD').trim()).toISOString();
  return new Map([
    ['catalog.json', JSON.stringify(catalog)],
    ['feed.xml', createFeed({ ...catalog, releases, updated, siteUrl: site.siteUrl })],
    ['llms.txt', createLlmsText({ ...catalog, siteUrl: site.siteUrl })],
    ['data/search-docs.json', JSON.stringify(documents)],
    ['data/releases.json', JSON.stringify(releases)],
    ...results.flatMap((result) => result.files),
  ]);
}

try {
  process.chdir(resolve(options.root));
  const files = build();
  GENERATED.forEach((name) => rmSync(join(out, name), { recursive: true, force: true }));
  for (const [path, content] of files) {
    mkdirSync(dirname(join(out, path)), { recursive: true });
    writeFileSync(join(out, path), content);
  }
  const { plugins } = JSON.parse(files.get('catalog.json'));
  console.log(`Catalog is built, plugins: ${plugins.length}, files: ${files.size}`);
} catch (error) {
  console.error(`✘ ${error.message}`);
  process.exitCode = 1;
}
