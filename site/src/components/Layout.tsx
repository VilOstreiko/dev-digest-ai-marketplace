import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import type { Catalog } from '../lib/catalog';
import { CatalogContext } from '../lib/catalog-context';
import { useJson } from '../lib/resource';
import { Footer } from './Footer';
import { Header } from './Header';
import styles from './Layout.module.css';
import { SEARCH_FIELD } from './SearchField';
import { Loading, LoadError } from './States';

export function Layout() {
  const catalog = useJson<Catalog>('catalog.json');
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (!document.activeElement?.matches(SEARCH_FIELD)) {
      main.current?.focus({ preventScroll: true });
    }
  }, [pathname]);

  return (
    <CatalogContext value={catalog.status === 'ready' ? catalog.data : null}>
      <a className={styles.skip} href="#content">
        Skip to content
      </a>
      <Header />
      <main id="content" ref={main} tabIndex={-1} className={styles.main}>
        {catalog.status === 'loading' && <Loading />}
        {catalog.status === 'error' && <LoadError what="the catalog" onRetry={catalog.retry} />}
        {catalog.status === 'ready' && <Outlet />}
      </main>
      <Footer />
      <ScrollRestoration />
    </CatalogContext>
  );
}
