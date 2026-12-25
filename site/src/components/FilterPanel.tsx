import { ARTIFACT_TYPES } from '../lib/catalog';
import { useCatalog } from '../lib/catalog-context';
import { TYPE_LABELS } from '../lib/labels';
import type { Filters } from '../search/filters';
import { TypeDot } from './Badge';
import styles from './FilterPanel.module.css';

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((other) => other !== item) : [...list, item];
}

export function FilterPanel({ filters, onChange }: Props) {
  const { counts, plugins, artifacts } = useCatalog();
  const keywords = [...new Set(plugins.flatMap((plugin) => plugin.keywords))].sort();
  const authors = new Map<string, number>();
  for (const { author } of [...plugins, ...artifacts]) {
    if (author) authors.set(author, (authors.get(author) ?? 0) + 1);
  }

  return (
    <div className={styles.panel}>
      <div className={styles.heading}>
        <h2>Filters</h2>
        <button
          type="button"
          onClick={() => onChange({ types: [], keywords: [], author: null })}
        >
          Reset
        </button>
      </div>
      <div role="group" aria-labelledby="filter-type">
        <h3 id="filter-type">Type</h3>
        <ul className={styles.list}>
          {ARTIFACT_TYPES.map((type) => (
            <li key={type}>
              <button
                type="button"
                className={styles.option}
                aria-pressed={filters.types.includes(type)}
                onClick={() => onChange({ ...filters, types: toggle(filters.types, type) })}
              >
                <TypeDot type={type} />
                <span className={styles.label}>{TYPE_LABELS[type].many}</span>
                <span className={styles.count}>{counts[type]}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {keywords.length > 0 && (
        <div role="group" aria-labelledby="filter-keywords">
          <h3 id="filter-keywords">Keywords</h3>
          <ul className={styles.keywords}>
            {keywords.map((keyword) => (
              <li key={keyword}>
                <button
                  type="button"
                  className={styles.keyword}
                  aria-pressed={filters.keywords.includes(keyword)}
                  onClick={() =>
                    onChange({ ...filters, keywords: toggle(filters.keywords, keyword) })
                  }
                >
                  {keyword}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {authors.size > 0 && (
        <div role="group" aria-labelledby="filter-author">
          <h3 id="filter-author">Author</h3>
          <ul className={styles.list}>
            {[...authors].map(([author, count]) => (
              <li key={author}>
                <button
                  type="button"
                  className={styles.option}
                  aria-pressed={filters.author === author}
                  onClick={() =>
                    onChange({ ...filters, author: filters.author === author ? null : author })
                  }
                >
                  <span className={styles.label}>{author}</span>
                  <span className={styles.count}>{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
