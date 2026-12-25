import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { commit, createRepository, setVersion } from '../site/fixtures/repository.mjs';

const GENERATOR = join(import.meta.dirname, 'build-catalog.mjs');
const REPOSITORY = join(import.meta.dirname, '..');
const workspace = mkdtempSync(join(tmpdir(), 'catalog-'));
after(() => rmSync(workspace, { recursive: true, force: true }));

function generate(root, out) {
  return spawnSync('node', [GENERATOR, '--root', root, '--out', out], { encoding: 'utf8' });
}

function build(root, name) {
  const out = join(workspace, `${name}-out`);
  const result = generate(root, out);
  assert.equal(result.status, 0, result.stderr);
  const read = (path) => readFileSync(join(out, path), 'utf8');
  return { out, read, json: (path) => JSON.parse(read(path)) };
}

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
}

function createPlugin(name) {
  const root = join(workspace, name);
  write(join(root, '.claude-plugin/marketplace.json'), {
    name: 'test',
    owner: { name: 'Test' },
    plugins: [{ name: 'demo', source: './plugins/demo', description: 'Demo' }],
  });
  write(join(root, 'plugins/demo/.claude-plugin/plugin.json'), { name: 'demo', version: '1.0.0' });
  return root;
}

describe('fixture marketplace', () => {
  let result;
  let catalog;
  const artifact = (id) => catalog.artifacts.find((item) => item.id === id);
  const plugin = (name) => catalog.plugins.find((item) => item.name === name);

  before(() => {
    result = build(createRepository('marketplace', join(workspace, 'marketplace')), 'marketplace');
    catalog = result.json('catalog.json');
  });

  test('counts every artifact type', () => {
    assert.deepEqual(catalog.counts, { plugin: 6, skill: 7, agent: 2, command: 1, hook: 4, mcp: 2 });
    assert.equal(catalog.schemaVersion, 1);
    assert.match(catalog.commit, /^[0-9a-f]{40}$/);
  });

  test('reads plugin fields', () => {
    const { displayName, version, updated, author, compatibility, dependencies } =
      plugin('react-toolkit');
    assert.equal(displayName, 'React Toolkit');
    assert.equal(version, '1.2.0');
    assert.equal(updated, '2026-03-10T09:00:00.000Z');
    assert.equal(author, 'Frontend Guild');
    assert.equal(compatibility, '>=2.1.323');
    assert.deepEqual(dependencies, [
      { name: 'shared-standards', version: '^1.0.0', internal: true },
      { name: 'design-tokens', marketplace: 'another-marketplace', internal: false },
    ]);
    assert.equal(plugin('shared-standards').displayName, 'Shared Standards');
    assert.equal(plugin('untrusted-markdown').displayName, 'untrusted-markdown');
    assert.equal(plugin('shared-standards').compatibility, undefined);
  });

  test('reads skills, agents and commands', () => {
    const skill = artifact('skill:react-toolkit/refactor-component');
    assert.equal(skill.invocation, '/react-toolkit:refactor-component');
    assert.deepEqual(skill.tools, ['Read', 'Grep', 'Bash(npm run lint *)']);
    assert.equal(skill.author, 'Frontend Guild');
    assert.match(
      skill.sourceUrl,
      /blob\/master\/plugins\/react-toolkit\/skills\/refactor-component\/SKILL\.md$/,
    );
    assert.equal(
      artifact('agent:react-toolkit/review:accessibility').invocation,
      '@agent-react-toolkit:review:accessibility',
    );
    assert.equal(artifact('agent:react-toolkit/review:accessibility').slug, 'review-accessibility');
    assert.equal(artifact('command:react-toolkit/migrate:hooks').invocation, '/react-toolkit:migrate:hooks');
    assert.equal(artifact('skill:shared-standards/testing-standards').invocation, undefined);
  });

  test('makes one hook per event and matcher with a unique slug', () => {
    const hooks = catalog.artifacts.filter(({ type }) => type === 'hook');
    assert.deepEqual(
      hooks.map(({ name, slug }) => [name, slug]),
      [
        ['PostToolUse · Write|Edit', 'posttooluse-write-edit'],
        ['SessionStart', 'sessionstart'],
        ['PreToolUse · Write|Edit', 'pretooluse-write-edit'],
        ['PreToolUse · Write, Edit', 'pretooluse-write-edit-2'],
      ],
    );
    assert.ok(hooks.every(({ config, contentUrl }) => config && !contentUrl));
  });

  test('lists what a plugin runs', () => {
    const { runs, runsCode } = plugin('react-toolkit');
    assert.equal(runsCode, true);
    assert.deepEqual(
      runs.machine.map(({ kind, command, label }) => [kind, command ?? label]),
      [
        ['inline', 'git diff --name-only origin/main'],
        ['inline', 'node --version\nnpm ls react'],
        ['hook', '"${CLAUDE_PLUGIN_ROOT}/scripts/format.sh"'],
        ['script', 'scripts/format.sh'],
        ['script', 'skills/audit-component/scripts/collect-metrics.mjs'],
      ],
    );
    assert.deepEqual(runs.agentTools[0].disallowed, ['Write', 'Edit']);
    assert.equal(runs.preapproved.length, 3);
  });

  test('separates local and remote servers', () => {
    const { runs } = plugin('postgres-inspector');
    assert.deepEqual(
      runs.machine.map(({ kind }) => kind),
      ['mcp', 'script'],
    );
    assert.equal(
      runs.machine[0].command,
      'node "${CLAUDE_PLUGIN_ROOT}/scripts/server.mjs" --mode "read only"',
    );
    assert.deepEqual(
      runs.network.map(({ kind, target }) => [kind, target]),
      [
        ['mcp', 'https://docs.example.com/mcp'],
        ['declared', 'telemetry.example.com'],
      ],
    );
  });

  test('covers components without a card', () => {
    const { other, runs } = plugin('workbench');
    assert.deepEqual(
      other.map(({ kind }) => kind),
      ['mod', 'lsp', 'monitor', 'output-style', 'theme', 'workflow'],
    );
    const kinds = new Set(runs.machine.map(({ kind }) => kind));
    assert.deepEqual([...kinds], ['hook', 'mod', 'lsp', 'monitor', 'script']);
    assert.ok(runs.machine.some(({ owner }) => owner === 'release-notes'));
    assert.ok(runs.network.some(({ kind }) => kind === 'http-hook'));
    const { text } = result.json('data/search-docs.json').find(({ id }) => id === 'plugin:workbench');
    for (const name of ['gopls', 'error-log', 'register.js', 'terse', 'midnight', 'release-audit']) {
      assert.ok(text.includes(name), name);
    }
  });

  test('does not flag a plugin with instructions only', () => {
    const { runs, runsCode } = plugin('shared-standards');
    assert.equal(runsCode, false);
    assert.deepEqual(runs.machine, []);
  });

  test('takes an external plugin from its entry only', () => {
    const { external, sourceUrl, author, runs } = plugin('hosted-elsewhere');
    assert.equal(external, true);
    assert.equal(sourceUrl, 'https://github.com/example-org/hosted-elsewhere');
    assert.equal(author, 'Example Org');
    assert.equal(runs, undefined);
  });

  test('follows a symlink inside the repository to its real source', () => {
    const skill = artifact('skill:untrusted-markdown/code-review');
    assert.equal(skill.path, 'plugins/untrusted-markdown/skills/shared-review/SKILL.md');
    assert.match(skill.sourceUrl, /plugins\/shared-standards\/skills\/code-review\/SKILL\.md$/);
  });

  test('publishes the content and the text to search', () => {
    assert.match(result.read(plugin('react-toolkit').contentUrl), /^# React Toolkit/);
    const skill = artifact('skill:react-toolkit/refactor-component');
    assert.match(result.read(skill.contentUrl), /^---\nname: refactor-component/);
    const { text } = result.json('data/search-docs.json').find(({ id }) => id === skill.id);
    assert.match(text, /compound component/);
    assert.equal(skill.text, undefined);
  });

  test('lists releases newest first', () => {
    const releases = result.json('data/releases.json');
    assert.deepEqual(
      releases.slice(0, 3).map(({ plugin: name, version, first }) => [name, version, first]),
      [
        ['react-toolkit', '1.2.0', false],
        ['shared-standards', '1.0.1', false],
        ['untrusted-markdown', '0.1.0', true],
      ],
    );
    assert.match(releases[0].text, /^### Added\n\n- `audit-component`/);
    assert.doesNotMatch(releases[0].text, /formatter hook[\s\S]*migrate/);
    assert.deepEqual(releases[1].commits, ['fix(shared-standards): reword the review rules']);
  });

  test('publishes releases as an Atom feed', () => {
    const feed = result.read('feed.xml');
    const releases = result.json('data/releases.json');
    const site = 'https://vilostreiko.github.io/dev-digest-ai-marketplace/';
    assert.match(feed, /^<\?xml version="1\.0" encoding="utf-8"\?>\n<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
    assert.equal(feed.match(/<entry>/g).length, releases.length);
    assert.ok(feed.includes(`<updated>${releases[0].date}</updated>`));
    assert.ok(feed.includes('<title>React Toolkit 1.2.0</title>'));
    assert.ok(feed.includes(`<link href="${site}plugins/react-toolkit"/>`));
    assert.ok(feed.includes('add &lt;b&gt;markup&lt;/b&gt; &amp; entities'));
    const ids = [...feed.matchAll(/<id>(.*?)<\/id>/g)].map(([, id]) => id);
    assert.equal(new Set(ids).size, releases.length + 1);
  });

  test('describes every artifact in llms.txt with a link that works', () => {
    const text = result.read('llms.txt');
    const site = 'https://vilostreiko.github.io/dev-digest-ai-marketplace/';
    assert.match(text, /^# dev-digest-ai-marketplace\n/);
    assert.ok(text.includes('/plugin install react-toolkit --marketplace https://github.com/VilOstreiko/dev-digest-ai-marketplace.git'));
    assert.equal(text.match(/^- /gm).length, catalog.plugins.length + catalog.artifacts.length);
    const pages = [...text.matchAll(/\]\((https:\/\/vilostreiko[^)]+)\)/g)].map(([, url]) => url);
    assert.equal(pages.length, [...catalog.plugins, ...catalog.artifacts].filter(({ contentUrl }) => contentUrl).length);
    pages.forEach((url) => assert.ok(existsSync(join(result.out, decodeURI(url.slice(site.length)))), url));
  });

  test('replaces old output and keeps other files', () => {
    write(join(result.out, 'content/removed/README.md'), 'old');
    write(join(result.out, 'robots.txt'), 'keep');
    build(join(workspace, 'marketplace'), 'marketplace');
    assert.equal(existsSync(join(result.out, 'content/removed')), false);
    assert.equal(existsSync(join(result.out, 'robots.txt')), true);
  });
});

describe('releases', () => {
  const manifest = 'plugins/demo/.claude-plugin/plugin.json';

  function createHistory(name) {
    const root = createPlugin(name);
    commit(root, '2026-01-01T10:00:00Z', 'feat(demo): first version');
    write(join(root, 'plugins/demo/README.md'), '# Demo');
    commit(root, '2026-01-02T10:00:00Z', 'docs(demo): add a readme');
    write(join(root, 'unrelated.txt'), 'x');
    commit(root, '2026-01-03T10:00:00Z', 'chore: unrelated');
    write(join(root, manifest), { name: 'demo', version: '1.0.0', license: 'MIT' });
    commit(root, '2026-01-04T10:00:00Z', 'chore(demo): set a license');
    setVersion(root, 'demo', '1.1.0');
    commit(root, '2026-01-05T12:00:00+02:00', 'feat(demo): second version');
    return root;
  }

  test('use commit titles without a changelog', () => {
    const { json } = build(createHistory('history-plain'), 'history-plain');
    const releases = json('data/releases.json');
    assert.deepEqual(
      releases.map(({ version, date, first, commits }) => ({ version, date, first, commits })),
      [
        {
          version: '1.1.0',
          date: '2026-01-05T10:00:00.000Z',
          first: false,
          commits: [
            'feat(demo): second version',
            'chore(demo): set a license',
            'docs(demo): add a readme',
          ],
        },
        {
          version: '1.0.0',
          date: '2026-01-01T10:00:00.000Z',
          first: true,
          commits: ['feat(demo): first version'],
        },
      ],
    );
    assert.equal(json('catalog.json').plugins[0].updated, '2026-01-05T10:00:00.000Z');
  });

  test('prefer the changelog section and take the date from git', () => {
    const root = createHistory('history-changelog');
    write(
      join(root, 'plugins/demo/CHANGELOG.md'),
      '# Changelog\n\n## [Unreleased]\n\n## [1.1.0] - 1999-01-01\n\n- Skills `one`, **two**; `mcp__a__b`\n\n## 1.0\n\n- Wrong\n',
    );
    commit(root, '2026-01-06T10:00:00Z', 'docs(demo): add a changelog');
    const [second, first] = build(root, 'history-changelog').json('data/releases.json');
    assert.equal(second.text, '- Skills `one`, **two**; `mcp__a__b`');
    assert.equal(second.summary, 'Skills one, two; mcp a b');
    assert.equal(second.date, '2026-01-05T10:00:00.000Z');
    assert.equal(second.commits, undefined);
    assert.equal(first.text, undefined);
    assert.deepEqual(first.commits, ['feat(demo): first version']);
  });
});

describe('edge cases', () => {
  function assertFails(root, ...patterns) {
    const result = generate(root, join(workspace, 'failed-out'));
    assert.equal(result.status, 1);
    patterns.forEach((pattern) => assert.match(result.stderr, pattern));
    assert.equal(existsSync(join(workspace, 'failed-out')), false);
  }

  test('an empty catalog builds', () => {
    const { json, read } = build(createRepository('empty', join(workspace, 'empty')), 'empty');
    assert.match(read('feed.xml'), /<updated>\d{4}-\d{2}-\d{2}T/);
    assert.doesNotMatch(read('feed.xml'), /<entry>/);
    assert.match(read('llms.txt'), /There are no plugins yet/);
    assert.deepEqual(json('catalog.json').plugins, []);
    assert.deepEqual(json('data/search-docs.json'), []);
    assert.deepEqual(json('data/releases.json'), []);
  });

  test('broken frontmatter fails and names the file', () => {
    const root = createRepository('broken-frontmatter', join(workspace, 'broken'));
    assertFails(root, /plugins\/broken\/skills\/bad\/SKILL\.md: invalid YAML frontmatter/);
  });

  test('a skill without frontmatter fails and names the file', () => {
    const root = createPlugin('no-frontmatter');
    write(join(root, 'plugins/demo/skills/one/SKILL.md'), 'Text');
    commit(root, '2026-01-01T10:00:00Z', 'test');
    assertFails(root, /plugins\/demo\/skills\/one\/SKILL\.md: missing YAML frontmatter/);
  });

  test('invalid JSON fails and names the file', () => {
    const root = createPlugin('bad-json');
    write(join(root, 'plugins/demo/hooks/hooks.json'), '{');
    commit(root, '2026-01-01T10:00:00Z', 'test');
    assertFails(root, /plugins\/demo\/hooks\/hooks\.json: /);
  });

  test('a duplicate id fails and names both files', () => {
    const root = createPlugin('duplicate');
    for (const folder of ['one', 'two']) {
      write(join(root, `plugins/demo/skills/${folder}/SKILL.md`), '---\nname: same\ndescription: Same\n---\n');
    }
    commit(root, '2026-01-01T10:00:00Z', 'test');
    assertFails(root, /skills\/two\/SKILL\.md: duplicate id/, /skills\/one\/SKILL\.md/);
  });

  test('a symlink that points outside fails and names the file', () => {
    const root = createPlugin('outside');
    write(join(workspace, 'secret.md'), 'outside');
    symlinkSync(join(workspace, 'secret.md'), join(root, 'plugins/demo/notes.md'));
    commit(root, '2026-01-01T10:00:00Z', 'test');
    assertFails(root, /plugins\/demo\/notes\.md: points outside the repository/);
  });
});

test('a build from the repository root has real plugins only', () => {
  const { out, json } = build(REPOSITORY, 'real');
  const marketplace = JSON.parse(
    readFileSync(join(REPOSITORY, '.claude-plugin/marketplace.json'), 'utf8'),
  );
  const names = marketplace.plugins.map(({ name }) => name);
  const catalog = json('catalog.json');
  assert.deepEqual(catalog.plugins.map(({ name }) => name), names);
  assert.ok(catalog.artifacts.every(({ plugin, path }) => names.includes(plugin) && !path.startsWith('site/')));
  const content = join(out, 'content');
  const folders = existsSync(content) ? readdirSync(content) : [];
  assert.ok(folders.every((name) => names.includes(name)));
});
