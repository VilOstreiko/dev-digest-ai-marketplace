import type { ArtifactType } from '../lib/catalog';
import { TYPE_LABELS } from '../lib/labels';
import styles from './Badge.module.css';

export function TypeBadge({ type }: { type: ArtifactType }) {
  return (
    <span className={styles.type} data-type={type}>
      {TYPE_LABELS[type].one}
    </span>
  );
}

export function VersionBadge({ version }: { version: string }) {
  return (
    <span className={styles.version} data-type="plugin">
      v{version}
    </span>
  );
}

export function TypeDot({ type }: { type: ArtifactType }) {
  return <span className={styles.dot} data-type={type} aria-hidden="true" />;
}
