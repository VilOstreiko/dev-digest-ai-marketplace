import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import site from './site.config.json' with { type: 'json' };

const FIXTURE_MODE = 'fixture-';

export default defineConfig(({ mode }) => {
  const fixture = mode.startsWith(FIXTURE_MODE) && `.fixtures/${mode.slice(FIXTURE_MODE.length)}`;
  return {
    base: new URL(site.siteUrl).pathname,
    publicDir: fixture ? `${fixture}/public` : 'public',
    build: { outDir: fixture ? `${fixture}/dist` : 'dist', emptyOutDir: true },
    plugins: [react()],
  };
});
