import { Link } from 'react-router';
import { REPOSITORY_URL, toRepositoryFile } from '../lib/site';
import styles from './ui.module.css';

export function Loading() {
  return (
    <p className={styles.narrow} role="status">
      Loading…
    </p>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div className={styles.narrow}>
      <div className={styles.notice} role="alert">
        <h1>Couldn't load {what}</h1>
        <p>Check your connection and try again. The same plugins are also listed on GitHub.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={onRetry}>
            Try again
          </button>
          <a className={styles.button} href={REPOSITORY_URL}>
            Open GitHub
          </a>
        </div>
      </div>
    </div>
  );
}

export function EmptyCatalog() {
  return (
    <section className={styles.notice}>
      <div className={styles.emoji} aria-hidden="true">
        📦
      </div>
      <h2>The catalog is empty</h2>
      <p>There are no plugins yet. The first one appears here as soon as it is merged.</p>
      <div className={styles.actions}>
        <Link className={styles.primary} to="/get-started">
          Get started
        </Link>
        <a className={styles.button} href={toRepositoryFile('CONTRIBUTING.md')}>
          CONTRIBUTING.md
        </a>
      </div>
    </section>
  );
}
