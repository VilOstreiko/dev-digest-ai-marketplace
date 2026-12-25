# Assets, metadata and hosting

## Images

- Use `next/image`. Give it `width` and `height`, or `fill` inside a positioned parent, so the layout does not shift.
- With `fill` or a responsive width, set `sizes`. Without it the browser assumes the full viewport width and downloads too much.
- Load the largest above-the-fold image early, and only that one.
- Allow remote hosts with `images.remotePatterns`, as narrowly as possible. `images.domains` is deprecated.

Defaults that changed in Next.js 16:

| Setting | New default |
|---|---|
| `images.qualities` | `[75]`; add the other values you use |
| `images.minimumCacheTTL` | 4 hours |
| `images.imageSizes` | 16 is no longer included |
| `images.maximumRedirects` | 3 |
| Local image with a query string | needs `images.localPatterns` with `search` |
| Images from local IP addresses | blocked |

## Fonts and scripts

- Load fonts with `next/font`. It hosts them with the app and avoids layout shift. Create each font once in a shared module, and expose it as a CSS variable when Tailwind or CSS modules need it.
- Load third-party scripts with `next/script`. `afterInteractive` is the default; use `lazyOnload` for chat widgets and similar.

## Metadata

- Export `metadata` or `generateMetadata` from Server Components only.
- Set `metadataBase` in the root layout, so Open Graph URLs are absolute.
- When the page and its metadata need the same record, wrap the read in React's `cache()`.
- Use the file conventions `opengraph-image`, `sitemap` and `robots`. In Next.js 16 the image function receives `params` and `id` as promises, and `sitemap` receives `id` as one.

## Self-hosting

- `output: 'standalone'` produces a small server for containers. Copy `public/` and `.next/static/` next to it.
- With several instances:
  - set the same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` for all of them, or actions fail with "Failed to find Server Action";
  - share the cache through a cache handler, because the default one lives in each instance's memory;
  - set `deploymentId`, so old clients survive a rolling deployment.
- `NEXT_PUBLIC_*` values are fixed at build time. Read runtime configuration on the server.
- Turn off response buffering in the reverse proxy, or streaming does not reach the browser.

## Sources

- https://nextjs.org/docs/app/guides/upgrading/version-16
- https://nextjs.org/docs/app/api-reference/components/image
- https://nextjs.org/docs/app/guides/self-hosting
