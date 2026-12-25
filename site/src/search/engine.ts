import MiniSearch, { type Query } from 'minisearch';
import { stemmer } from 'stemmer';
import {
  listArtifacts,
  type Artifact,
  type ArtifactType,
  type Catalog,
  type SearchDocument,
} from '../lib/catalog.ts';
import { TYPE_LABELS } from '../lib/labels.ts';

export interface Hit {
  artifact: Artifact;
  text: string;
  terms: string[];
}

export interface SearchResult {
  hits: Hit[];
  partial: boolean;
}

export interface FragmentPart {
  text: string;
  match: boolean;
}

const FIELDS = { name: 8, keywords: 5, description: 3, plugin: 2, text: 1 };
const TYPE_BOOST = 3;
const RAW_BOOST = 0.3;
const FILLERS = new Set(
  (
    'a an the i im me my we us our you your it its is are am be been to of in on at as for from with by and or ' +
    'that this these those there which what who how when where why do does did can could would should will ' +
    'need needs want wants looking look find get give show help please some something any anything ' +
    'have has like so just about into'
  ).split(' '),
);
const TYPE_WORDS: Record<string, ArtifactType> = {
  plugin: 'plugin',
  plugins: 'plugin',
  skill: 'skill',
  skills: 'skill',
  agent: 'agent',
  agents: 'agent',
  subagent: 'agent',
  subagents: 'agent',
  command: 'command',
  commands: 'command',
  hook: 'hook',
  hooks: 'hook',
  mcp: 'mcp',
};

const tokenize = (text: string) => text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const toVariants = (word: string) => [...new Set([word, stemmer(word)])];
const toFuzzy = (word: string) => (word.length >= 6 ? 2 : word.length >= 4 ? 1 : 0);

export function compareByDefault(a: Artifact, b: Artifact): number {
  const byType = Number(b.type === 'plugin') - Number(a.type === 'plugin');
  return byType || a.displayName.localeCompare(b.displayName) || a.id.localeCompare(b.id);
}

export function readQuery(query: string): { words: string[]; types: Set<ArtifactType> } {
  const all = [...new Set(tokenize(query.toLowerCase().replace(/['’]/g, '')))];
  const meaningful = all.filter((word) => !FILLERS.has(word));
  const required = meaningful.filter((word) => !Object.hasOwn(TYPE_WORDS, word));
  const types = new Set(
    meaningful.filter((word) => Object.hasOwn(TYPE_WORDS, word)).map((word) => TYPE_WORDS[word]),
  );
  return { words: [required, meaningful, all].find((list) => list.length > 0) ?? [], types };
}

export function createEngine(catalog: Catalog, documents: SearchDocument[]) {
  const artifacts = listArtifacts(catalog);
  const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
  const texts = new Map(documents.map(({ id, text }) => [id, text]));
  const index = new MiniSearch({
    fields: Object.keys(FIELDS),
    tokenize,
    processTerm: (term) => toVariants(term.toLowerCase()),
    searchOptions: { boost: FIELDS, processTerm: (term) => term, tokenize: (term) => [term] },
  });
  index.addAll(
    artifacts.map(({ id, type, name, displayName, keywords, description, plugin }) => ({
      id,
      name: name === displayName ? name : `${name} ${displayName}`,
      keywords: keywords.join(' '),
      description,
      plugin,
      text: `${TYPE_LABELS[type].one} ${texts.get(id) ?? ''}`,
    })),
  );

  function toWordQuery(word: string): Query {
    const [raw, stem] = toVariants(word);
    const boostTerm = (term: string) => (stem && term === raw ? RAW_BOOST : 1);
    const exact: Query = {
      combineWith: 'OR',
      queries: [
        { combineWith: 'OR', prefix: true, boostTerm, queries: [raw] },
        ...(stem ? [{ combineWith: 'OR' as const, queries: [stem] }] : []),
      ],
    };
    if (index.search(exact).length > 0) return exact;
    return { combineWith: 'OR', fuzzy: toFuzzy, boostTerm, queries: toVariants(word) };
  }

  function search(query: string): SearchResult {
    const { words, types } = readQuery(query);
    if (words.length === 0) {
      const hits = artifacts
        .toSorted(compareByDefault)
        .map((artifact) => ({ artifact, text: '', terms: [] }));
      return { hits, partial: false };
    }
    const queries = words.map(toWordQuery);
    const boostDocument = (id: string) => (types.has(byId.get(id)!.type) ? TYPE_BOOST : 1);
    let results = index.search({ combineWith: 'AND', queries }, { boostDocument });
    const partial = results.length === 0 && words.length > 1;
    if (partial) results = index.search({ combineWith: 'OR', queries }, { boostDocument });

    const countWords = (terms: string[]) =>
      words.filter((word) => toVariants(word).some((variant) => terms.includes(variant))).length;
    const hits = results
      .map(({ id, score, match, queryTerms }) => ({
        artifact: byId.get(id)!,
        text: texts.get(id) ?? '',
        terms: Object.keys(match).filter((term) => match[term].includes('text')),
        score,
        matched: partial ? countWords(queryTerms) : words.length,
      }))
      .sort(
        (a, b) =>
          b.matched - a.matched ||
          b.score - a.score ||
          compareByDefault(a.artifact, b.artifact),
      );
    return { hits, partial: partial && hits.length > 0 };
  }

  return { search };
}

export function findFragment(text: string, terms: string[]): FragmentPart[] {
  if (terms.length === 0) return [];
  const words = terms.toSorted((a, b) => b.length - a.length).join('|');
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})[\\p{L}\\p{N}]*`, 'giu');
  const first = text.search(pattern);
  if (first === -1) return [];
  const from = first < 50 ? 0 : text.indexOf(' ', first - 50) + 1;
  const end = from + 140 >= text.length ? text.length : text.lastIndexOf(' ', from + 140);
  const window = text.slice(from, Math.max(end, first + 1));
  const parts: FragmentPart[] = [];
  let position = 0;
  for (const match of window.matchAll(pattern)) {
    parts.push({ text: window.slice(position, match.index), match: false });
    parts.push({ text: match[0], match: true });
    position = match.index + match[0].length;
  }
  parts.push({ text: window.slice(position), match: false });
  if (from > 0) parts.unshift({ text: '…', match: false });
  if (end < text.length) parts.push({ text: '…', match: false });
  return parts.filter((part) => part.text);
}
