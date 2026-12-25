import { Link, useParams } from 'react-router';
import { TypeDot, VersionBadge } from '../components/Badge';
import { BundleButton } from '../components/BundleButton';
import detail from '../components/detail.module.css';
import { Document } from '../components/Document';
import { InstallBlock } from '../components/InstallBlock';
import { ReleaseText } from '../components/ReleaseText';
import { RunsSection } from '../components/RunsSection';
import ui from '../components/ui.module.css';
import {
  ARTIFACT_TYPES,
  toArtifactPath,
  type Dependency,
  type Plugin as PluginData,
  type Release,
} from '../lib/catalog';
import { useCatalog, useTitle } from '../lib/catalog-context';
import { formatDate, OTHER_LABELS, TYPE_LABELS } from '../lib/labels';
import { describeArtifact } from '../lib/meta';
import { useJson } from '../lib/resource';
import { NotFound } from './NotFound';
import styles from './Plugin.module.css';

function Contents({ plugin }: { plugin: PluginData }) {
  const artifacts = useCatalog().artifacts.filter((artifact) => artifact.plugin === plugin.name);
  const other = plugin.other ?? [];
  if (artifacts.length + other.length === 0) return null;
  return (
    <section className={detail.section} aria-labelledby="contents">
      <h2 id="contents">Contents</h2>
      <div className={styles.groups}>
        {ARTIFACT_TYPES.map((type) => {
          const items = artifacts.filter((artifact) => artifact.type === type);
          return (
            items.length > 0 && (
              <div key={type}>
                <h3 className={styles.groupTitle}>
                  <TypeDot type={type} />
                  {TYPE_LABELS[type].many}
                  <span>{items.length}</span>
                </h3>
                <ul className={styles.items}>
                  {items.map((artifact) => (
                    <li key={artifact.id}>
                      <Link to={toArtifactPath(artifact)} className={styles.item}>
                        <strong>{artifact.displayName}</strong>
                        {artifact.invocation && <code>{artifact.invocation}</code>}
                        <span>{artifact.description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )
          );
        })}
        {other.length > 0 && (
          <div>
            <h3 className={styles.groupTitle}>
              Also includes<span>{other.length}</span>
            </h3>
            <ul className={styles.chips}>
              {other.map(({ kind, name, sourceUrl }) => (
                <li key={`${kind}/${name}`}>
                  <a href={sourceUrl}>
                    <span>{OTHER_LABELS[kind]}</span> {name} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

function Dependencies({ dependencies }: { dependencies: Dependency[] }) {
  return (
    <section className={detail.section} aria-labelledby="dependencies">
      <h2 id="dependencies">Dependencies</h2>
      <ul className={styles.chips}>
        {dependencies.map(({ name, version, marketplace, internal }) => {
          const label = [marketplace ? `${name}@${marketplace}` : name, version]
            .filter(Boolean)
            .join(' ');
          return (
            <li key={label}>
              {internal ? <Link to={`/plugins/${name}`}>{label}</Link> : <span>{label}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Changelog({ plugin }: { plugin: PluginData }) {
  const releases = useJson<Release[]>('data/releases.json');
  if (releases.status !== 'ready') return null;
  const own = releases.data.filter((release) => release.plugin === plugin.name);
  if (own.length === 0) return null;
  return (
    <section className={detail.section} aria-labelledby="changelog">
      <h2 id="changelog">Changelog</h2>
      <ol className={styles.releases}>
        {own.map((release) => (
          <li key={release.commit}>
            <div className={styles.releaseTop}>
              <strong>v{release.version}</strong>
              <time dateTime={release.date}>{formatDate(release.date)}</time>
              {release.first && <span>New</span>}
            </div>
            <ReleaseText release={release} sourceUrl={plugin.sourceUrl?.replace('/tree/', '/blob/') + '/'} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function PluginDetails({ plugin }: { plugin: PluginData }) {
  const { displayName, version, compatibility, description, author, updated, sourceUrl } = plugin;
  useTitle(describeArtifact(plugin));

  return (
    <div className={styles.page}>
      <Link to="/search" className={detail.back}>
        ← All artifacts
      </Link>
      <div className={styles.top}>
        <div className={styles.logo} aria-hidden="true">
          ◆
        </div>
        <div className={styles.summary}>
          <div className={styles.title}>
            <h1>{displayName}</h1>
            {version && <VersionBadge version={version} />}
            {compatibility && (
              <span className={styles.compatibility}>Claude Code {compatibility}</span>
            )}
          </div>
          <p className={styles.description}>{description}</p>
          <p className={styles.meta}>
            {[author, updated && `updated ${formatDate(updated)}`].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      <InstallBlock plugin={plugin.name} />
      <div className={styles.actions}>
        <BundleButton className={ui.button} plugin={plugin.name} />
        {sourceUrl && (
          <a className={ui.button} href={sourceUrl}>
            View on GitHub ↗
          </a>
        )}
      </div>

      {plugin.external && (
        <p className={styles.external}>Contents are hosted elsewhere and not listed here.</p>
      )}
      {plugin.runs && <RunsSection runs={plugin.runs} />}
      <Contents plugin={plugin} />
      {plugin.dependencies && plugin.dependencies.length > 0 && (
        <Dependencies dependencies={plugin.dependencies} />
      )}
      {plugin.contentUrl && (
        <section className={detail.section} aria-labelledby="readme">
          <h2 id="readme">README</h2>
          <Document
            contentUrl={plugin.contentUrl}
            sourceUrl={`${sourceUrl?.replace('/tree/', '/blob/')}/README.md`}
          />
        </section>
      )}
      <Changelog plugin={plugin} />
    </div>
  );
}

export function Component() {
  const { plugin: name } = useParams();
  const plugin = useCatalog().plugins.find((item) => item.name === name);
  return plugin ? <PluginDetails key={plugin.name} plugin={plugin} /> : <NotFound />;
}
