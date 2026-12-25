import { useMemo } from 'react';
import type { Catalog, SearchDocument } from '../lib/catalog';
import { useCatalog } from '../lib/catalog-context';
import { useJson, type Resource } from '../lib/resource';
import { createEngine, type SearchResult } from './engine';

const engines = new WeakMap<SearchDocument[], ReturnType<typeof createEngine>>();
const NO_DOCUMENTS: SearchDocument[] = [];

function getEngine(catalog: Catalog, documents: SearchDocument[]) {
  const engine = engines.get(documents) ?? createEngine(catalog, documents);
  engines.set(documents, engine);
  return engine;
}

export function useSearch(query: string): Resource<SearchResult> {
  const catalog = useCatalog();
  const documents = useJson<SearchDocument[]>('data/search-docs.json');
  const loaded = documents.status === 'ready' ? documents.data : undefined;
  const isBrowsing = query.trim() === '';

  const result = useMemo(() => {
    const available = loaded ?? (isBrowsing ? NO_DOCUMENTS : undefined);
    return available && getEngine(catalog, available).search(query);
  }, [catalog, loaded, isBrowsing, query]);

  if (result) return { status: 'ready', data: result };
  return documents.status === 'error' ? documents : { status: 'loading' };
}
