import { Link } from 'react-router';
import { REPOSITORY_URL } from '../lib/site';
import { useTheme } from '../lib/theme';
import styles from './Header.module.css';
import { GitHubIcon, SearchIcon } from './icons';
import { SearchField } from './SearchField';

export function Header() {
  const [theme, toggleTheme] = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.logo}>
        <span className={styles.mark} aria-hidden="true">
          ◆
        </span>
        <span className={styles.name}>Catalog</span>
        <span className={styles.chip}>dev-digest</span>
      </Link>
      <div className={styles.search}>
        <SearchField id="header" placeholder="Search the catalog…" />
      </div>
      <Link to="/search" className={styles.searchLink}>
        <SearchIcon />
        <span className="visually-hidden">Search</span>
      </Link>
      <button type="button" className={styles.icon} onClick={toggleTheme}>
        <span aria-hidden="true">{theme === 'dark' ? '☾' : '☀'}</span>
        <span className="visually-hidden">Switch to the {nextTheme} theme</span>
      </button>
      <a href={REPOSITORY_URL} className={styles.github}>
        <span className={styles.githubText}>GitHub ↗</span>
        <GitHubIcon />
      </a>
    </header>
  );
}
