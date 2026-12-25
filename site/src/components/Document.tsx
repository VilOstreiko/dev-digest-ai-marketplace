import { lazy, Suspense } from 'react';
import { useText } from '../lib/resource';
import styles from './detail.module.css';

const Markdown = lazy(() => import('./Markdown'));
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---(\r?\n|$)/;

export function Document({ contentUrl, sourceUrl }: { contentUrl: string; sourceUrl?: string }) {
  const content = useText(contentUrl);
  if (content.status === 'error') {
    return (
      <div className={styles.document} role="alert">
        <p>
          Couldn't load this document.{' '}
          <button type="button" className={styles.retry} onClick={content.retry}>
            Try again
          </button>{' '}
          or <a href={sourceUrl}>read it on GitHub</a>.
        </p>
      </div>
    );
  }
  return (
    <div className={styles.document}>
      <Suspense fallback={<p role="status">Loading…</p>}>
        {content.status === 'loading' ? (
          <p role="status">Loading…</p>
        ) : (
          <Markdown text={content.data.replace(FRONTMATTER, '')} sourceUrl={sourceUrl} />
        )}
      </Suspense>
    </div>
  );
}
