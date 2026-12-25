import { useMemo } from 'react';
import { Link } from 'react-router';
import { toArtifactPath } from '../lib/catalog';
import { useCatalog } from '../lib/catalog-context';
import { toInstallCommand } from '../lib/commands';
import { findFragment, type Hit } from '../search/engine';
import styles from './ArtifactCard.module.css';
import { TypeBadge } from './Badge';
import { BundleButton } from './BundleButton';
import { CopyButton } from './CopyButton';

export function ArtifactCard({ hit }: { hit: Hit }) {
  const { artifact, text, terms } = hit;
  const { type, displayName, version, description, keywords, plugin, author } = artifact;
  const { marketplace, plugins } = useCatalog();
  const fragment = useMemo(() => findFragment(text, terms), [text, terms]);
  const owner = plugins.find(({ name }) => name === plugin);
  const describe = `for ${displayName}`;

  return (
    <article className={styles.card}>
      <div className={styles.body}>
        <div className={styles.top}>
          <TypeBadge type={type} />
          {owner?.runsCode && <span className={styles.runs}>Runs code</span>}
          {version && <span className={styles.version}>v{version}</span>}
        </div>
        <h2>
          <Link to={toArtifactPath(artifact)}>{displayName}</Link>
        </h2>
        <p className={styles.description}>{description}</p>
        {fragment.length > 0 && (
          <p className={styles.fragment}>
            {fragment.map(({ text: part, match }, index) =>
              match ? <mark key={index}>{part}</mark> : part,
            )}
          </p>
        )}
        {keywords.length > 0 && (
          <ul className={styles.keywords} aria-label="Keywords">
            {keywords.slice(0, 3).map((keyword) => (
              <li key={keyword}>#{keyword}</li>
            ))}
          </ul>
        )}
      </div>
      <div className={styles.footer}>
        <span className={styles.meta}>{[plugin, author].filter(Boolean).join(' · ')}</span>
        <div className={styles.actions}>
          <CopyButton
            className={styles.button}
            text={toInstallCommand(marketplace, plugin)}
            describe={describe}
          />
          <BundleButton className={styles.button} plugin={plugin} describe={describe} />
          <Link className={styles.open} to={toArtifactPath(artifact)}>
            Open<span className="visually-hidden"> {displayName}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
