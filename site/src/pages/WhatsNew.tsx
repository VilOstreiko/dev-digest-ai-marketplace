import { Link } from 'react-router';
import detail from '../components/detail.module.css';
import { ReleaseText } from '../components/ReleaseText';
import { EmptyCatalog, LoadError, Loading } from '../components/States';
import ui from '../components/ui.module.css';
import type { Release } from '../lib/catalog';
import { useCatalog, useTitle } from '../lib/catalog-context';
import { formatDate } from '../lib/labels';
import { PAGES } from '../lib/meta';
import { useJson } from '../lib/resource';
import { toRepositoryFile } from '../lib/site';
import styles from './WhatsNew.module.css';

export function Component() {
  const { plugins } = useCatalog();
  const releases = useJson<Release[]>('data/releases.json');
  const labels = new Map(plugins.map(({ name, displayName }) => [name, displayName]));
  useTitle(PAGES.whatsNew);

  return (
    <div className={styles.page}>
      <Link to="/" className={detail.back}>
        ← Home
      </Link>
      <div className={styles.heading}>
        <h1>What's new</h1>
        <a className={ui.button} href={`${import.meta.env.BASE_URL}feed.xml`}>
          Subscribe
          <span className="visually-hidden"> to the Atom feed</span>
        </a>
      </div>
      {releases.status === 'loading' && <Loading />}
      {releases.status === 'error' && <LoadError what="the releases" onRetry={releases.retry} />}
      {releases.status === 'ready' && releases.data.length === 0 && plugins.length === 0 && (
        <EmptyCatalog />
      )}
      {releases.status === 'ready' && releases.data.length === 0 && plugins.length > 0 && (
        <p>There are no releases yet.</p>
      )}
      {releases.status === 'ready' && releases.data.length > 0 && (
        <ol className={styles.releases}>
          {releases.data.map((release) => (
            <li key={`${release.plugin}@${release.commit}`}>
              <div className={styles.version}>
                <strong>v{release.version}</strong>
                <time dateTime={release.date}>{formatDate(release.date)}</time>
              </div>
              <div className={styles.body}>
                <h2>
                  <Link to={`/plugins/${release.plugin}`}>
                    {labels.get(release.plugin) ?? release.plugin}
                  </Link>
                  {release.first && <span>New</span>}
                </h2>
                <ReleaseText
                  release={release}
                  sourceUrl={toRepositoryFile(`plugins/${release.plugin}/`)}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
