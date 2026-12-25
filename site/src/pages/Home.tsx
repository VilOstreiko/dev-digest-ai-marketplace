import { Link } from 'react-router';
import { TypeDot, VersionBadge } from '../components/Badge';
import { SearchField } from '../components/SearchField';
import { EmptyCatalog } from '../components/States';
import { ARTIFACT_TYPES, type Catalog, type Release } from '../lib/catalog';
import { useCatalog, useTitle } from '../lib/catalog-context';
import { formatDate, TYPE_LABELS } from '../lib/labels';
import { PAGES } from '../lib/meta';
import { useJson } from '../lib/resource';
import styles from './Home.module.css';

const TILES = ['plugin', 'skill', 'agent', 'command', 'mcp'] as const;

function listTopKeywords({ plugins }: Catalog): string[] {
  const counts = new Map<string, number>();
  for (const keyword of plugins.flatMap(({ keywords }) => keywords)) {
    counts.set(keyword, (counts.get(keyword) ?? 0) + 1);
  }
  return [...counts]
    .sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
    .slice(0, 7)
    .map(([keyword]) => keyword);
}

function LatestReleases({ plugins }: Catalog) {
  const releases = useJson<Release[]>('data/releases.json');
  if (releases.status !== 'ready' || releases.data.length === 0) return null;
  const labels = new Map(plugins.map(({ name, displayName }) => [name, displayName]));
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2>What's new</h2>
        <Link to="/whats-new">All releases →</Link>
      </div>
      <ul className={styles.releases}>
        {releases.data.slice(0, 4).map(({ plugin, version, date, summary }) => (
          <li key={`${plugin}@${version}@${date}`}>
            <Link to={`/plugins/${plugin}`} className={styles.release}>
              <VersionBadge version={version} />
              <span className={styles.releaseText}>
                <strong>{labels.get(plugin) ?? plugin}</strong>
                <span>{summary}</span>
              </span>
              <time dateTime={date}>{formatDate(date)}</time>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Home() {
  const catalog = useCatalog();
  const { counts, plugins } = catalog;
  useTitle(PAGES.home);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Plugins · skills · agents for Claude Code</p>
        <h1>Find the right artifact and install it with one copy-paste</h1>
        <SearchField
          id="home"
          large
          placeholder="Describe what you need, e.g. skill for React refactoring"
        />
        {plugins.length > 0 && (
          <ul className={styles.keywords} aria-label="Popular keywords">
            {listTopKeywords(catalog).map((keyword) => (
              <li key={keyword}>
                <Link to={`/search?keyword=${encodeURIComponent(keyword)}`}>#{keyword}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {plugins.length === 0 ? (
        <EmptyCatalog />
      ) : (
        <>
          <ul className={styles.tiles}>
            {TILES.map((type) => (
              <li key={type}>
                <Link to={`/search?type=${type}`} className={styles.tile}>
                  <span className={styles.count}>{counts[type]}</span>
                  <span className={styles.label}>{TYPE_LABELS[type].many}</span>
                </Link>
              </li>
            ))}
          </ul>
          <LatestReleases {...catalog} />
          <section className={styles.section}>
            <div className={styles.heading}>
              <h2>Browse by type</h2>
            </div>
            <ul className={styles.types}>
              {ARTIFACT_TYPES.map((type) => (
                <li key={type}>
                  <Link to={`/search?type=${type}`} className={styles.type}>
                    <TypeDot type={type} />
                    <span>{TYPE_LABELS[type].many}</span>
                    <span className={styles.typeCount}>{counts[type]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
