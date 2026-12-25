import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { CommandBlock } from '../components/CommandBlock';
import detail from '../components/detail.module.css';
import { useCatalog, useTitle } from '../lib/catalog-context';
import {
  MINIMUM_VERSION,
  toInstallCommand,
  toSessionCommands,
  toUpdateCommand,
} from '../lib/commands';
import { PAGES } from '../lib/meta';
import { REPOSITORY_URL, toRepositoryFile } from '../lib/site';
import styles from './GetStarted.module.css';

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className={styles.step}>
      <span className={styles.number} aria-hidden="true">
        {number}
      </span>
      <div className={styles.body}>
        <h2>{title}</h2>
        {children}
      </div>
    </li>
  );
}

export function Component() {
  const { marketplace, plugins } = useCatalog();
  const plugin = plugins[0]?.name ?? '<plugin>';
  useTitle(PAGES.getStarted);

  return (
    <div className={styles.page}>
      <Link to="/" className={detail.back}>
        ← Home
      </Link>
      <h1>Get started</h1>
      <p className={styles.lead}>
        One command installs a plugin and adds this marketplace. Plugins can run code with your user
        permissions, so read <a href={toRepositoryFile('docs/SECURITY.md')}>Security</a> first.
      </p>
      <ol className={styles.steps}>
        <Step number={1} title="Install a plugin">
          <p>
            Run this in a Claude Code session. It also adds the marketplace and needs Claude Code{' '}
            {MINIMUM_VERSION} or later.
          </p>
          <CommandBlock
            command={toInstallCommand(marketplace, plugin)}
            prompt=">"
            describe="the install command"
          />
        </Step>
        <Step number={2} title="Or browse first">
          <p>
            Add the marketplace, then pick a plugin in <code>/plugin</code>.
          </p>
          <CommandBlock
            command={toSessionCommands(marketplace, [])[0]}
            prompt=">"
            describe="the command that adds the marketplace"
          />
        </Step>
        <Step number={3} title="Keep it updated">
          <p>Update the plugin in the shell, then reload plugins in the session.</p>
          <CommandBlock
            command={toUpdateCommand(marketplace, plugin)}
            prompt="$"
            describe="the update command"
          />
          <CommandBlock command="/reload-plugins" prompt=">" describe="the reload command" />
          <p>
            Or turn on auto-update in <code>/plugin</code> → <strong>Marketplaces</strong>.
          </p>
        </Step>
      </ol>
      <section className={styles.note}>
        <h2>Updating the marketplace isn't updating plugins</h2>
        <p>
          <code>claude plugin marketplace update</code> run in the shell refreshes only the list of
          plugins. The installed ones stay on their version until you update them.
        </p>
      </section>
      <section className={styles.note}>
        <h2>On claude.ai and in Cowork</h2>
        <p>
          Open <a href="https://claude.ai/customize/plugins">claude.ai/customize/plugins</a>, choose{' '}
          <strong>Add</strong> → <strong>Add marketplace</strong> and enter this address:
        </p>
        <CommandBlock command={REPOSITORY_URL} describe="the marketplace address" />
      </section>
    </div>
  );
}
