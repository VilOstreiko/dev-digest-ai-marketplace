import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

const SCRIPT = join(import.meta.dirname, 'tag-releases.mjs');
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};

let root;
let work;

function git(...args) {
  const result = spawnSync('git', args, { cwd: work, encoding: 'utf8', env });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function commit(files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(work, path)), { recursive: true });
    writeFileSync(join(work, path), content);
  }
  git('add', '--all');
  git('commit', '--quiet', '--message', 'change');
  return git('rev-parse', 'HEAD');
}

const manifest = (name, version) => ({
  [`plugins/${name}/.claude-plugin/plugin.json`]: JSON.stringify({ name, version }),
});
const tagReleases = (...args) => spawnSync('node', [SCRIPT, ...args], { cwd: work, encoding: 'utf8', env });
const remoteCommit = (tag) => git('ls-remote', '--tags', 'origin', `refs/tags/${tag}^{}`).split('\t')[0];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'tag-releases-'));
  work = join(root, 'work');
  mkdirSync(work);
  git('init', '--quiet', '--bare', '../origin.git');
  git('init', '--quiet', '--initial-branch', 'master');
  git('remote', 'add', 'origin', '../origin.git');
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

test('tags the commit that last changed the plugin', () => {
  const release = commit(manifest('demo', '1.0.0'));
  commit({ 'README.md': 'later' });

  const result = tagReleases('--push');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(remoteCommit('demo--v1.0.0'), release);
  assert.equal(git('for-each-ref', '--format=%(objecttype) %(subject)', 'refs/tags/demo--v1.0.0'), 'tag demo 1.0.0');
});

test('tags the merge commit and not the commit of the branch', () => {
  commit(manifest('demo', '1.0.0'));
  tagReleases('--push');
  git('switch', '--quiet', '--create', 'change');
  commit(manifest('demo', '1.1.0'));
  git('switch', '--quiet', 'master');
  git('merge', '--quiet', '--no-ff', '--no-edit', 'change');

  tagReleases('--push');

  assert.equal(remoteCommit('demo--v1.1.0'), git('rev-parse', 'master'));
});

test('never moves a tag that is already released', () => {
  const release = commit(manifest('demo', '1.0.0'));
  tagReleases('--push');
  commit({ 'plugins/demo/README.md': 'changed without a new version' });

  const result = tagReleases('--push');

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Every plugin version is tagged/);
  assert.equal(remoteCommit('demo--v1.0.0'), release);
});

test('tags only the plugins with a new version', () => {
  commit({ ...manifest('one', '1.0.0'), ...manifest('two', '1.0.0') });
  tagReleases('--push');
  commit(manifest('two', '1.0.1'));

  const result = tagReleases('--push');

  assert.match(result.stdout, /^Tagging two--v1\.0\.1 at [0-9a-f]{7}\n$/);
});

test('changes nothing without --push', () => {
  commit(manifest('demo', '1.0.0'));

  const result = tagReleases();

  assert.match(result.stdout, /^Would tag demo--v1\.0\.0/);
  assert.equal(git('tag'), '');
  assert.equal(git('ls-remote', '--tags', 'origin'), '');
});

test('fails on a version that is not MAJOR.MINOR.PATCH', () => {
  commit(manifest('demo', '1.0'));

  const result = tagReleases('--push');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /"version" must be MAJOR\.MINOR\.PATCH/);
});
