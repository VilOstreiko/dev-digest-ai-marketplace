import type { ReactNode } from 'react';
import { useCatalog } from '../lib/catalog-context';
import { MINIMUM_VERSION, toInstallCommand } from '../lib/commands';
import { CommandBlock } from './CommandBlock';
import styles from './detail.module.css';

export function InstallBlock({ plugin, note }: { plugin: string; note?: ReactNode }) {
  const { marketplace } = useCatalog();
  return (
    <div className={styles.install}>
      <CommandBlock command={toInstallCommand(marketplace, plugin)} prompt=">" copy="Copy install" />
      <p className={styles.hint}>
        {note}
        Run it in a Claude Code session. It also adds the marketplace and needs Claude Code{' '}
        {MINIMUM_VERSION} or later.
      </p>
    </div>
  );
}
