import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import type { Catalog } from '../src/lib/catalog.ts';
import { describeRoutes } from '../src/lib/meta.ts';

const EMPTY = 'http://localhost:4172/dev-digest-ai-marketplace/';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const catalog: Catalog = JSON.parse(read('../.fixtures/marketplace/dist/catalog.json'));
const routes = [
  ...describeRoutes(catalog).map(({ path }) => path.slice(1) || './'),
  'search?q=refactoring',
  'search?q=nothing-like-this',
  'bundle?plugins=react-toolkit,nope',
  'plugins/unknown',
];

async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}

async function findProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .options({ rules: { 'target-size': { enabled: true } } })
    .withTags(TAGS)
    .analyze();
  return violations.flatMap(({ id, nodes }) => nodes.map(({ html, any }) => [id, html, any[0]?.message]));
}

const useLongShortcut = () => Object.defineProperty(navigator, 'platform', { value: 'Win32' });

const findOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const screens = [
  ...routes,
  ...['', 'search', 'whats-new', 'get-started', 'bundle'].map((path) => EMPTY + path),
];
const GROUP = 6;
const groups = Array.from({ length: Math.ceil(screens.length / GROUP) }, (_, index) =>
  screens.slice(index * GROUP, (index + 1) * GROUP),
);

for (const theme of ['dark', 'light']) {
  for (const width of [1280, 360]) {
    groups.forEach((group, index) => {
      test(`every screen is accessible and fits: ${theme}, ${width}px, part ${index + 1}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
        await page.addInitScript(useLongShortcut);
        for (const url of group) {
          await open(page, url);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          expect.soft(await findProblems(page), url).toEqual([]);
          expect.soft(await findOverflow(page), url).toBeLessThanOrEqual(0);
        }
      });
    });
  }

  test(`open layers are accessible: ${theme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
    await page.addInitScript(useLongShortcut);
    await open(page, './');
    await page.keyboard.press('ControlOrMeta+k');
    await expect(page.getByRole('option')).toHaveCount(8);
    expect(await findProblems(page)).toEqual([]);

    await open(page, 'bundle?plugins=react-toolkit,shared-standards');
    for (const tab of ['Shell', 'Team project']) {
      await page.getByRole('tab', { name: tab }).click();
      expect(await findProblems(page)).toEqual([]);
    }

    await page.setViewportSize({ width: 360, height: 800 });
    await open(page, 'search?type=skill&keyword=react');
    await page.getByRole('button', { name: 'Filters (2)' }).click();
    await page.getByRole('button', { name: /^Copy install/ }).first().click();
    expect(await findProblems(page)).toEqual([]);
    expect(await findOverflow(page)).toBeLessThanOrEqual(0);
  });
}

test('the theme switch keeps the choice', async ({ page }) => {
  await open(page, './');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('banner').getByRole('button', { name: /theme/i }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('typing on Home on a phone keeps the focus in a visible field', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page, './');
  await page.getByRole('main').getByRole('searchbox').pressSequentially('react hooks');
  await expect(page).toHaveURL(/\?q=react\+hooks$/);
  await expect(page.getByRole('main').getByRole('searchbox')).toBeFocused();
  await expect(page.getByRole('main').getByRole('searchbox')).toHaveValue('react hooks');
});

test('an empty catalog invites to start', async ({ page }) => {
  await open(page, EMPTY);
  await expect(page.getByRole('heading', { name: 'The catalog is empty' })).toBeVisible();
  await expect(page.getByRole('heading', { name: "What's new" })).toHaveCount(0);
  await page.getByRole('main').getByRole('link', { name: 'Get started' }).click();
  await expect(page.getByText('/plugin install <plugin> --marketplace')).toBeVisible();
});

test('no page asks other sites for anything', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (request) => {
    const { origin } = new URL(request.url());
    if (origin !== new URL(baseURL!).origin && request.resourceType() !== 'image') foreign.push(request.url());
  });
  for (const url of ['./', 'search?q=react', 'plugins/react-toolkit', 'plugins/untrusted-markdown', 'whats-new', 'get-started', 'bundle?plugins=react-toolkit']) {
    await open(page, url);
  }
  expect(foreign).toEqual([]);
});

test('Home loads at most 200 KB of gzipped JavaScript', async ({ page }) => {
  const scripts: Promise<Buffer>[] = [];
  page.on('response', (response) => {
    if (new URL(response.url()).pathname.endsWith('.js')) scripts.push(response.body());
  });
  await open(page, './');
  const sizes = (await Promise.all(scripts)).map((body) => gzipSync(body).length);
  expect(sizes.length).toBeGreaterThan(0);
  expect(sizes.reduce((total, size) => total + size, 0)).toBeLessThanOrEqual(200 * 1024);
});

test('a catalog that fails to load can be retried', async ({ page }) => {
  await page.route('**/catalog.json', (route) => route.abort());
  await page.goto('./');
  const alert = page.getByRole('alert');
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('link', { name: 'Open GitHub' })).toHaveAttribute('href', /^https:\/\/github\.com\//);
  await page.unroute('**/catalog.json');
  await alert.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Find the right artifact/);
});
