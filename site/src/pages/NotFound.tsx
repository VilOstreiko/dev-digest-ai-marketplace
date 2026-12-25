import { Link } from 'react-router';
import styles from '../components/ui.module.css';
import { useTitle } from '../lib/catalog-context';
import { SITE_NAME } from '../lib/meta';

export function NotFound() {
  useTitle({ title: `Page not found · ${SITE_NAME}` });
  return (
    <div className={styles.narrow}>
      <div className={styles.notice}>
        <h1>Page not found</h1>
        <p>The plugin may have been renamed or removed.</p>
        <div className={styles.actions}>
          <Link className={styles.primary} to="/search">
            Search the catalog
          </Link>
          <Link className={styles.button} to="/">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
