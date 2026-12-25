import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { Artifact, Catalog, SearchDocument } from '../src/lib/catalog.ts';
import { createEngine, findFragment, readQuery } from '../src/search/engine.ts';
import { applyFilters } from '../src/search/filters.ts';

const data = join(import.meta.dirname, '../.fixtures/marketplace/public');
const read = (path: string) => JSON.parse(readFileSync(join(data, path), 'utf8'));
const catalog: Catalog = read('catalog.json');
const documents: SearchDocument[] = read('data/search-docs.json');
const engine = createEngine(catalog, documents);
const ids = (query: string) => engine.search(query).hits.map(({ artifact }) => artifact.id);

describe('expected first result', () => {
  const expected: [string, string][] = [
    ['react', 'plugin:react-toolkit'],
    ['React Toolkit', 'plugin:react-toolkit'],
    ['skill for React refactoring', 'skill:react-toolkit/refactor-component'],
    ['I need a skill for code review', 'skill:shared-standards/code-review'],
    ['refactring', 'skill:react-toolkit/refactor-component'],
    ['postgers', 'plugin:postgres-inspector'],
    ['accessibilty agent', 'agent:react-toolkit/review:accessibility'],
    ['mcp server for postgres', 'mcp:postgres-inspector/postgres'],
    ['class components to hooks command', 'command:react-toolkit/migrate:hooks'],
    ['refactori', 'plugin:react-toolkit'],
    ['refactoring', 'skill:react-toolkit/refactor-component'],
    ['compound component', 'skill:react-toolkit/refactor-component'],
    ['gopls', 'plugin:workbench'],
    ['hook that formats after Write', 'hook:react-toolkit/PostToolUse · Write|Edit'],
    ['slow sql', 'agent:postgres-inspector/query-planner'],
    ['how to', 'plugin:react-toolkit'],
  ];
  for (const [query, id] of expected) {
    test(query, () => assert.equal(ids(query)[0], id, ids(query).slice(0, 5).join(', ')));
  }
});

test('Cyrillic finds nothing', () => {
  assert.deepEqual(engine.search('рефакторинг компонентів'), { hits: [], partial: false });
});

test('filler and type words are not required', () => {
  assert.deepEqual(readQuery('I need a skill for code review').words, ['code', 'review']);
  assert.deepEqual([...readQuery('I need a skill for code review').types], ['skill']);
  assert.deepEqual(readQuery('a skill please').words, ['skill']);
  assert.deepEqual(readQuery('How do I').words, ['how', 'do', 'i']);
});

test('a type word ranks its type higher and keeps the others', () => {
  const types = engine.search('react skill').hits.map(({ artifact }) => artifact.type);
  assert.equal(types[0], 'skill');
  assert.ok(types.includes('plugin'));
});

test('full matches hide partial ones, which are shown when there are none', () => {
  const full = engine.search('react accessibility');
  assert.equal(full.partial, false);
  const partial = engine.search('react kubernetes');
  assert.equal(partial.partial, true);
  assert.equal(partial.hits[0].artifact.plugin, 'react-toolkit');
  assert.equal(engine.search('kubernetes').partial, false);
});

test('without a query lists plugins first, then by name', () => {
  const { hits } = engine.search('');
  assert.equal(hits.length, catalog.plugins.length + catalog.artifacts.length);
  const types = hits.map(({ artifact }) => artifact.type);
  assert.equal(types.lastIndexOf('plugin'), catalog.plugins.length - 1);
});

test('filters combine and sorting is stable', () => {
  const { hits } = engine.search('');
  const filtered = applyFilters(
    hits,
    { types: ['skill', 'agent'], keywords: ['react', 'sql'], author: 'Frontend Guild' },
    'name',
  );
  assert.deepEqual(
    filtered.map(({ artifact }) => artifact.name),
    ['audit-component', 'refactor-component', 'review:accessibility'],
  );
  const recent = applyFilters(hits, { types: ['plugin'], keywords: [], author: null }, 'updated');
  assert.equal(recent[0].artifact.name, 'react-toolkit');
  assert.equal(recent.at(-1)?.artifact.name, 'hosted-elsewhere');
});

test('the fragment marks the matching words', () => {
  const hit = engine.search('compound').hits[0];
  const parts = findFragment(hit.text, hit.terms);
  assert.deepEqual(parts.filter(({ match }) => match).map(({ text }) => text), ['compound']);
  assert.ok(parts.map(({ text }) => text).join('').length < 160);
});

test('answers within 50 ms with 500 artifacts', () => {
  const artifacts: Artifact[] = [];
  const texts: SearchDocument[] = [];
  const vocabulary = documents.flatMap(({ text }) => text.split(' '));
  for (let index = 0; artifacts.length < 500; index += 1) {
    const source = catalog.artifacts[index % catalog.artifacts.length];
    const id = `${source.id}-${index}`;
    artifacts.push({ ...source, id, name: `${source.name}-${index}` });
    const words = Array.from({ length: 800 }, (_, i) => vocabulary[(index * 31 + i * 7) % vocabulary.length]);
    texts.push({ id, text: words.join(' ') });
  }
  const large = createEngine({ ...catalog, plugins: [], artifacts }, texts);
  const queries = ['react', 'I need a skill for code review', 'refactring componnet', 'postgres kubernetes'];
  queries.forEach((query) => large.search(query));
  for (const query of queries) {
    const start = performance.now();
    large.search(query);
    const duration = performance.now() - start;
    assert.ok(duration < 50, `${query}: ${duration.toFixed(1)} ms`);
  }
});
