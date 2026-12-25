import { ARTIFACT_TYPES, type Artifact, type ArtifactType } from '../lib/catalog.ts';
import { compareByDefault, type Hit } from './engine.ts';

export const SORTS = { relevance: 'Relevance', name: 'Name', updated: 'Recently updated' } as const;

export type Sort = keyof typeof SORTS;

export interface Filters {
  types: ArtifactType[];
  keywords: string[];
  author: string | null;
}

const split = (value: string | null) => (value ? value.split(',').filter(Boolean) : []);

export function readFilters(params: URLSearchParams): Filters {
  const types = split(params.get('type'));
  return {
    types: ARTIFACT_TYPES.filter((type) => types.includes(type)),
    keywords: split(params.get('keyword')),
    author: params.get('author'),
  };
}

export function readSort(params: URLSearchParams): Sort {
  const sort = params.get('sort') ?? '';
  return Object.hasOwn(SORTS, sort) ? (sort as Sort) : 'relevance';
}

function matches({ types, keywords, author }: Filters, artifact: Artifact): boolean {
  return (
    (types.length === 0 || types.includes(artifact.type)) &&
    (keywords.length === 0 || keywords.some((keyword) => artifact.keywords.includes(keyword))) &&
    (author === null || artifact.author === author)
  );
}

export function applyFilters(hits: Hit[], filters: Filters, sort: Sort): Hit[] {
  const visible = hits.filter(({ artifact }) => matches(filters, artifact));
  if (sort === 'relevance') return visible;
  return visible.sort(({ artifact: a }, { artifact: b }) =>
    sort === 'name'
      ? a.displayName.localeCompare(b.displayName) || compareByDefault(a, b)
      : (b.updated ?? '').localeCompare(a.updated ?? '') || compareByDefault(a, b),
  );
}
