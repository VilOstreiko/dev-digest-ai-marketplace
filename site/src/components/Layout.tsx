import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import type { Catalog } from '../lib/catalog';
import { CatalogContext } from '../lib/catalog-context';
import { useJson } from '../lib/resource';
import { Footer } from './Footer';
import { Header } from './Header';
import styles from './Layout.module.css';
import { Palette } from './Palette';
import { SEARCH_FIELD } from './SearchField';
import { Loading, LoadError } from './States';
import { Toast } from './Toast';

export function Layout() {
  const catalog = useJson<Catalog>('catalog.json');
  const pathname = useLocation().pathname.replace(/\/+$/, '');
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  const [isPaletteOpen, setPaletteOpen] = useState(false);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  useEffect(() => {
    function handleKeys(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      flushSync(() => setPaletteOpen((isOpen) => !isOpen));
    }
    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, []);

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
      <Header onOpenPalette={() => setPaletteOpen(true)} />
      <main id="content" ref={main} tabIndex={-1} className={styles.main}>
        {catalog.status === 'loading' && <Loading />}
        {catalog.status === 'error' && <LoadError what="the catalog" onRetry={catalog.retry} />}
        {catalog.status === 'ready' && <Outlet />}
      </main>
      <Footer />
      {catalog.status === 'ready' && <Palette isOpen={isPaletteOpen} onClose={closePalette} />}
      <Toast />
      <ScrollRestoration />
    </CatalogContext>
  );
}
