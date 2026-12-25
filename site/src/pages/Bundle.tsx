import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { VersionBadge } from '../components/Badge';
import { CommandBlock } from '../components/CommandBlock';
import { CopyButton } from '../components/CopyButton';
import { EmptyCatalog } from '../components/States';
import { Tabs } from '../components/Tabs';
import ui from '../components/ui.module.css';
import { replaceBundle, toggleInBundle, useBundle } from '../lib/bundle';
import type { Plugin } from '../lib/catalog';
import { useCatalog, useTitle } from '../lib/catalog-context';
import {
  toProjectCommands,
  toProjectSettings,
  toSessionCommands,
  toShellCommands,
} from '../lib/commands';
import { pluralize } from '../lib/labels';
import { PAGES } from '../lib/meta';
import styles from './Bundle.module.css';

function toShareLink(names: string[]): string {
  const query = names.map(encodeURIComponent).join(',');
  return `${location.origin}${import.meta.env.BASE_URL}bundle?plugins=${query}`;
}

function Setup({ names }: { names: string[] }) {
  const { marketplace } = useCatalog();
  const [autoUpdate, setAutoUpdate] = useState(false);

  const session = (
    <>
      <p>Run these in a Claude Code session, one at a time.</p>
      {toSessionCommands(marketplace, names).map((command) => (
        <CommandBlock key={command} command={command} prompt=">" describe={command} />
      ))}
    </>
  );
  const shell = (
    <>
      <p>Run these in the shell.</p>
      <CommandBlock
        command={toShellCommands(marketplace, names).join('\n')}
        prompt="$"
        copy="Copy all"
        describe="shell commands"
      />
    </>
  );
  const project = (
    <>
      <p>
        Add these keys to the existing <code>.claude/settings.json</code> of the project. Don't
        replace the file.
      </p>
      <button
        type="button"
        role="switch"
        aria-checked={autoUpdate}
        className={styles.switch}
        onClick={() => setAutoUpdate(!autoUpdate)}
      >
        <span aria-hidden="true" />
        Auto-update
      </button>
      <CommandBlock
        command={toProjectSettings(marketplace, names, autoUpdate)}
        copy="Copy settings"
      />
      <p>
        The file turns the plugins on but doesn't download them. Each teammate also runs this in the
        project folder:
      </p>
      <CommandBlock
        command={toProjectCommands(marketplace, names).join('\n')}
        prompt="$"
        copy="Copy all"
        describe="commands for teammates"
      />
    </>
  );

  return (
    <section className={styles.setup} aria-labelledby="setup">
      <h2 id="setup">Setup</h2>
      <Tabs
        label="Where to install"
        tabs={[
          { title: 'In a session', content: session },
          { title: 'Shell', content: shell },
          { title: 'Team project', content: project },
        ]}
      />
    </section>
  );
}

function PluginList({ plugins, isShared }: { plugins: Plugin[]; isShared: boolean }) {
  return (
    <ul className={styles.plugins}>
      {plugins.map(({ name, displayName, version, description, runsCode }) => (
        <li key={name}>
          <div className={styles.plugin}>
            <div className={styles.name}>
              <Link to={`/plugins/${name}`}>{displayName}</Link>
              {version && <VersionBadge version={version} />}
              {runsCode && <span className={styles.runs}>Runs code</span>}
            </div>
            <p>{description}</p>
          </div>
          {!isShared && (
            <button type="button" className={styles.remove} onClick={() => toggleInBundle(name)}>
              Remove<span className="visually-hidden"> {displayName}</span>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Component() {
  const catalog = useCatalog();
  const own = useBundle();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const shared = params.get('plugins');
  const isShared = shared !== null;
  const names = isShared
    ? [...new Set(shared.split(',').map((name) => name.trim()).filter(Boolean))]
    : own;
  const plugins = names.flatMap((name) => catalog.plugins.find((plugin) => plugin.name === name) ?? []);
  const known = plugins.map(({ name }) => name);
  const unknown = names.filter((name) => !known.includes(name));
  useTitle(PAGES.bundle);

  function applySharedBundle() {
    replaceBundle(known);
    navigate('/bundle');
  }

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <div>
          <h1>{isShared ? 'Shared bundle' : 'Your bundle'}</h1>
          <p>
            {isShared
              ? own.length > 0
                ? `Your own bundle has ${pluralize(own.length, 'plugin')} and stays as it is until you use this one.`
                : 'Someone shared this selection with you.'
              : 'Collect plugins, then copy the setup for all of them.'}
          </p>
        </div>
        {plugins.length > 0 && (
          <div className={styles.actions}>
            {isShared && (
              <button type="button" className={ui.primary} onClick={applySharedBundle}>
                Use this bundle
              </button>
            )}
            <CopyButton className={ui.button} text={toShareLink(known)} label="Copy link" />
          </div>
        )}
      </div>

      {unknown.length > 0 && (
        <div className={styles.warning} role="alert">
          <p>
            Skipped, not in this marketplace: <strong>{unknown.join(', ')}</strong>
          </p>
          {!isShared && (
            <button type="button" className={styles.remove} onClick={() => replaceBundle(known)}>
              Remove<span className="visually-hidden"> them from the bundle</span>
            </button>
          )}
        </div>
      )}

      {catalog.plugins.length === 0 && <EmptyCatalog />}
      {catalog.plugins.length > 0 && plugins.length === 0 && (
        <div className={ui.notice}>
          <h2>The bundle is empty</h2>
          <p>Choose “Add to bundle” on a card or a plugin page.</p>
          <Link className={ui.primary} to="/search?type=plugin">
            Browse plugins
          </Link>
        </div>
      )}
      {plugins.length > 0 && (
        <>
          <PluginList plugins={plugins} isShared={isShared} />
          <Setup names={known} />
        </>
      )}
    </div>
  );
}
