import { useDeferredValue, useLayoutEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { ArtifactCard } from '../components/ArtifactCard';
import { FilterPanel } from '../components/FilterPanel';
import { SEARCH_FIELD, SearchField } from '../components/SearchField';
import { EmptyCatalog, LoadError, Loading } from '../components/States';
import ui from '../components/ui.module.css';
import { useCatalog, useTitle } from '../lib/catalog-context';
import { pluralize } from '../lib/labels';
import { PAGES } from '../lib/meta';
import type { Hit } from '../search/engine';
import { applyFilters, readFilters, readSort, SORTS, type Filters } from '../search/filters';
import { useSearch } from '../search/useSearch';
import styles from './Search.module.css';

const NO_FILTERS: Filters = { types: [], keywords: [], author: null };

function focusVisibleField() {
  const fields = [...document.querySelectorAll<HTMLInputElement>(SEARCH_FIELD)];
  const field = fields.find((item) => item.offsetParent !== null);
  if (!field || fields.includes(document.activeElement as HTMLInputElement)) return;
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
}

function NoResults({ query, onReset }: { query: string; onReset: () => void }) {
  return (
    <div className={ui.notice}>
      <div className={ui.emoji} aria-hidden="true">
        🔍
      </div>
      <h2>Nothing found</h2>
      <p>
        Change the query or reset the filters.
        {/\p{Script=Cyrillic}/u.test(query) && ' Search works in English.'}
      </p>
      <button type="button" className={ui.button} onClick={onReset}>
        Reset filters
      </button>
    </div>
  );
}

function Results({ hits, isPartial }: { hits: Hit[]; isPartial: boolean }) {
  return (
    <>
      {isPartial && (
        <div className={styles.partial}>
          <h2>Partial matches</h2>
          <p>Nothing matches every word, so these match some of them.</p>
        </div>
      )}
      <ul className={styles.cards}>
        {hits.map((hit) => (
          <li key={hit.artifact.id}>
            <ArtifactCard hit={hit} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function Search() {
  const { plugins } = useCatalog();
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const [isPanelOpen, setPanelOpen] = useState(false);
  const query = params.get('q') ?? '';
  const filters = readFilters(params);
  const sort = readSort(params);
  const search = useSearch(useDeferredValue(query));
  const activeCount = filters.types.length + filters.keywords.length + (filters.author ? 1 : 0);
  const hits = search.status === 'ready' ? applyFilters(search.data.hits, filters, sort) : [];

  useTitle(PAGES.search);
  useLayoutEffect(() => {
    if (state?.typedIn) focusVisibleField();
  }, [state]);

  function update(changes: Record<string, string | null>) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true, preventScrollReset: true, flushSync: true },
    );
  }
  const updateFilters = ({ types, keywords, author }: Filters) =>
    update({ type: types.join(','), keyword: keywords.join(','), author });

  return (
    <div className={styles.page}>
      <div className={styles.mobileSearch}>
        <SearchField id="page" placeholder="Search the catalog…" />
      </div>
      <aside className={styles.aside} aria-label="Filters">
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={isPanelOpen}
          aria-controls="filters"
          onClick={() => setPanelOpen(!isPanelOpen)}
        >
          Filters{activeCount > 0 && ` (${activeCount})`}
        </button>
        <div id="filters" className={styles.filters} data-open={isPanelOpen || undefined}>
          <FilterPanel filters={filters} onChange={updateFilters} />
        </div>
      </aside>
      <section className={styles.results} aria-labelledby="results-title">
        <div className={styles.heading}>
          <div>
            <h1 id="results-title">{query ? `Results for “${query}”` : 'Browse the catalog'}</h1>
            <p role="status" aria-live="polite">
              {search.status === 'ready' && pluralize(hits.length, 'artifact')}
            </p>
          </div>
          <label className={styles.sort}>
            Sort by
            <select
              value={sort}
              onChange={({ target }) =>
                update({ sort: target.value === 'relevance' ? null : target.value })
              }
            >
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {search.status === 'loading' && <Loading />}
        {search.status === 'error' && <LoadError what="the search index" onRetry={search.retry} />}
        {search.status === 'ready' && hits.length > 0 && (
          <Results hits={hits} isPartial={search.data.partial} />
        )}
        {search.status === 'ready' && hits.length === 0 && plugins.length > 0 && (
          <NoResults query={query} onReset={() => updateFilters(NO_FILTERS)} />
        )}
        {search.status === 'ready' && plugins.length === 0 && <EmptyCatalog />}
      </section>
    </div>
  );
}
