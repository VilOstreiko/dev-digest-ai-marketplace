import { lazy, Suspense } from 'react';
import type { Release } from '../lib/catalog';
import styles from './detail.module.css';

const Markdown = lazy(() => import('./Markdown'));

export function ReleaseText({ release, sourceUrl }: { release: Release; sourceUrl?: string }) {
  const { text, commits, summary } = release;
  if (text === undefined) {
    return (
      <ul className={styles.commits}>
        {commits?.map((title, index) => (
          <li key={index}>{title}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className={styles.releaseText}>
      <Suspense fallback={<p>{summary}</p>}>
        <Markdown text={text} sourceUrl={sourceUrl} />
      </Suspense>
    </div>
  );
}
