import { spawnSync } from 'node:child_process';
import { existsSync, globSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const CATALOG = '.claude-plugin/marketplace.json';
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));

const errors = [];
const fail = (where, message) => errors.push(`${where}: ${message}`);

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}

function git(...args) {
  const result = run('git', args);
  if (result.status !== 0) throw new Error(`git ${args.join(' ')}: ${result.stderr.trim()}`);
  return result.stdout;
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(path, error.message);
    return null;
  }
}

function readJsonAt(ref, path) {
  const result = run('git', ['show', `${ref}:${path}`]);
  return result.status === 0 ? JSON.parse(result.stdout) : null;
}

function isNewer(version, base) {
  const next = version.split('.').map(Number);
  const previous = base.split('.').map(Number);
  const index = next.findIndex((part, i) => part !== previous[i]);
  return index !== -1 && next[index] > previous[index];
}

function runClaudeValidate(path, strict) {
  const args = ['plugin', 'validate', path, ...(strict ? ['--strict'] : [])];
  const result = run('claude', args);
  if (result.status !== 0) {
    fail(path, `claude plugin validate failed\n${result.stdout}${result.stderr}`);
  }
}

function checkFrontmatter(path) {
  const match = readFileSync(path, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!match) {
    fail(path, 'missing YAML frontmatter');
    return;
  }
  let data;
  try {
    data = parse(match[1]);
  } catch (error) {
    fail(path, `invalid YAML frontmatter: ${error.message}`);
    return;
  }
  for (const field of ['name', 'description']) {
    if (typeof data?.[field] !== 'string' || !data[field].trim()) {
      fail(path, `frontmatter needs a non-empty "${field}"`);
    }
  }
}

function checkEntry(entry, folders) {
  const where = `${CATALOG} (${entry.name})`;
  if (entry.version !== undefined) {
    fail(where, 'set "version" in plugin.json, not in the marketplace entry');
  }
  if (typeof entry.source !== 'string') return;
  if (entry.source !== `./plugins/${entry.name}`) {
    fail(where, `"source" must be "./plugins/${entry.name}"`);
  } else if (!folders.includes(entry.name)) {
    fail(where, `plugins/${entry.name} does not exist`);
  }
}

function checkPlugin(name, entries) {
  const root = `plugins/${name}`;
  const manifestPath = `${root}/.claude-plugin/plugin.json`;

  if (!entries.some((entry) => entry.source === `./${root}`)) {
    fail(root, `not listed in ${CATALOG}`);
  }
  if (!existsSync(`${root}/README.md`)) fail(root, 'README.md is missing');
  if (existsSync(`${root}/bin`)) {
    fail(root, 'top-level bin/ is rejected by claude.ai and Cowork, use scripts/');
  }

  const files = [
    ...globSync(`${root}/skills/*/SKILL.md`),
    ...globSync(`${root}/agents/**/*.md`),
  ];
  files.forEach(checkFrontmatter);

  if (!existsSync(manifestPath)) {
    fail(root, '.claude-plugin/plugin.json is missing');
    return;
  }
  const manifest = readJson(manifestPath);
  if (!manifest) return;
  if (manifest.name !== name) fail(manifestPath, `"name" must be "${name}"`);
  if (!VERSION.test(manifest.version ?? '')) {
    fail(manifestPath, '"version" must be set as MAJOR.MINOR.PATCH');
  }
  runClaudeValidate(root, true);
}

function checkAgainstBase(base, catalog, folders) {
  const mergeBase = git('merge-base', base, 'HEAD').trim();
  const changed = [
    ...git('diff', '--name-only', '--no-renames', '-z', mergeBase).split('\0'),
    ...git('ls-files', '--others', '--exclude-standard', '-z').split('\0'),
  ];

  for (const name of folders) {
    const manifestPath = `plugins/${name}/.claude-plugin/plugin.json`;
    if (!changed.some((path) => path.startsWith(`plugins/${name}/`))) continue;
    const previous = readJsonAt(base, manifestPath)?.version;
    const current = existsSync(manifestPath) && readJson(manifestPath)?.version;
    if (!VERSION.test(previous ?? '') || !VERSION.test(current || '')) continue;
    if (!isNewer(current, previous)) {
      fail(manifestPath, `plugin changed, so "version" must be higher than ${previous}`);
    }
  }

  const names = catalog.plugins.map((entry) => entry.name);
  for (const { name } of readJsonAt(base, CATALOG)?.plugins ?? []) {
    if (!names.includes(name) && !Object.hasOwn(catalog.renames ?? {}, name)) {
      fail(CATALOG, `"${name}" was removed or renamed, add it to "renames"`);
    }
  }
}

const catalog = readJson(CATALOG);
if (catalog && !Array.isArray(catalog.plugins)) fail(CATALOG, '"plugins" must be an array');

if (errors.length === 0) {
  const folders = readdirSync('plugins', { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map((item) => item.name);

  runClaudeValidate('.', catalog.plugins.length > 0);
  catalog.plugins.forEach((entry) => checkEntry(entry, folders));
  folders.forEach((name) => checkPlugin(name, catalog.plugins));
  if (process.env.BASE_REF) checkAgainstBase(process.env.BASE_REF, catalog, folders);
  if (errors.length === 0) console.log(`Marketplace is valid, plugins checked: ${folders.length}`);
}

if (errors.length > 0) {
  errors.forEach((error) => console.error(`✘ ${error}`));
  process.exitCode = 1;
}
