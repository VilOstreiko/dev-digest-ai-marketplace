import { Link, useParams } from 'react-router';
import { TypeBadge } from '../components/Badge';
import { BundleButton } from '../components/BundleButton';
import detail from '../components/detail.module.css';
import { Document } from '../components/Document';
import { InstallBlock } from '../components/InstallBlock';
import { ToolList } from '../components/ToolList';
import ui from '../components/ui.module.css';
import type { Artifact as ArtifactData } from '../lib/catalog';
import { useCatalog, useTitle } from '../lib/catalog-context';
import { describeArtifact } from '../lib/meta';
import styles from './Artifact.module.css';
import { NotFound } from './NotFound';

function ArtifactDetails({ artifact }: { artifact: ArtifactData }) {
  const { type, displayName, description, invocation, tools, sourceUrl, contentUrl } = artifact;
  const { plugins } = useCatalog();
  const owner = plugins.find(({ name }) => name === artifact.plugin)?.displayName;
  useTitle(describeArtifact(artifact));

  return (
    <div className={styles.page}>
      <nav aria-label="Breadcrumbs">
        <ol className={styles.breadcrumbs}>
          <li>
            <Link to="/">Catalog</Link>
          </li>
          <li>
            <Link to={`/plugins/${artifact.plugin}`}>{owner}</Link>
          </li>
          <li aria-current="page">{displayName}</li>
        </ol>
      </nav>
      <div className={styles.title}>
        <TypeBadge type={type} />
        <h1>{displayName}</h1>
        {invocation && <code className={styles.invocation}>{invocation}</code>}
      </div>
      <p className={styles.description}>{description}</p>
      {tools && (
        <div className={styles.tools}>
          <h2>{type === 'agent' ? 'Tools' : 'Pre-approved tools'}</h2>
          <ToolList tools={tools} />
        </div>
      )}

      <InstallBlock
        plugin={artifact.plugin}
        note={
          <>
            Installs the whole <em>{owner}</em> plugin.{' '}
          </>
        }
      />
      <div className={styles.actions}>
        <BundleButton className={ui.button} plugin={artifact.plugin} />
        <a className={ui.button} href={sourceUrl}>
          View on GitHub ↗
        </a>
      </div>

      {contentUrl ? (
        <section className={detail.section} aria-labelledby="documentation">
          <h2 id="documentation">Documentation</h2>
          <Document contentUrl={contentUrl} sourceUrl={sourceUrl} />
        </section>
      ) : (
        <section className={detail.section} aria-labelledby="configuration">
          <h2 id="configuration">Configuration</h2>
          <pre className={styles.config} tabIndex={0}>
            <code>{JSON.stringify(artifact.config, null, 2)}</code>
          </pre>
        </section>
      )}
    </div>
  );
}

export function Component() {
  const { plugin, type, name } = useParams();
  const artifact = useCatalog().artifacts.find(
    (item) => item.plugin === plugin && item.type === type && item.slug === name,
  );
  return artifact ? <ArtifactDetails key={artifact.id} artifact={artifact} /> : <NotFound />;
}
