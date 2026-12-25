import { createContext, useContext, useEffect } from 'react';
import type { Catalog } from './catalog';
import type { RouteMeta } from './meta';

export const CatalogContext = createContext<Catalog | null>(null);

export function useCatalog(): Catalog {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error('The catalog is not loaded');
  return catalog;
}

export function useTitle({ title }: Pick<RouteMeta, 'title'>) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
