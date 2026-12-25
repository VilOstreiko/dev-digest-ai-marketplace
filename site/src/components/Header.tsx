import { Link } from 'react-router';
import { useBundle } from '../lib/bundle';
import { REPOSITORY_URL } from '../lib/site';
import { useTheme } from '../lib/theme';
import styles from './Header.module.css';
import { GitHubIcon, SearchIcon } from './icons';
import { SearchField } from './SearchField';

const PALETTE_KEYS = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';

export function Header({ onOpenPalette }: { onOpenPalette: () => void }) {
  const bundle = useBundle();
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
      <button type="button" className={styles.palette} onClick={onOpenPalette}>
        {PALETTE_KEYS}
        <span className="visually-hidden">, open the command palette</span>
      </button>
      <button type="button" className={styles.icon} onClick={toggleTheme}>
        <span aria-hidden="true">{theme === 'dark' ? '☾' : '☀'}</span>
        <span className="visually-hidden">Switch to the {nextTheme} theme</span>
      </button>
      <Link to="/bundle" className={styles.bundle}>
        Bundle ({bundle.length})
      </Link>
      <a href={REPOSITORY_URL} className={styles.github}>
        <span className={styles.githubText}>GitHub ↗</span>
        <GitHubIcon />
      </a>
    </header>
  );
}
