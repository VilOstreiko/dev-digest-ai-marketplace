import { Link } from 'react-router';
import { REPOSITORY_URL, toRepositoryFile } from '../lib/site';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <nav aria-label="Site" className={styles.links}>
        <Link to="/get-started">Get started</Link>
        <Link to="/whats-new">What's new</Link>
        <a href={toRepositoryFile('CONTRIBUTING.md')}>Contribute</a>
        <a href={toRepositoryFile('docs/SECURITY.md')}>Security</a>
        <a href={REPOSITORY_URL}>GitHub</a>
      </nav>
    </footer>
  );
}
