import { expect, test, type Page } from '@playwright/test';

const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const bundleLink = (page: Page) => page.getByRole('banner').getByRole('link', { name: /^Bundle/ });

test('collects plugins and copies the setup for all of them', async ({ page }) => {
  await page.goto('plugins/react-toolkit');
  await page.getByRole('button', { name: 'Add to bundle' }).click();
  await page.goto('plugins/shared-standards');
  await page.getByRole('button', { name: 'Add to bundle' }).click();
  await expect(bundleLink(page)).toHaveText('Bundle (2)');
  await bundleLink(page).click();

  const session = page.getByRole('tabpanel');
  await expect(session.getByRole('button', { name: /^Copy/ })).toHaveCount(3);
  await session.getByRole('button', { name: /install react-toolkit@/ }).click();
  expect(await readClipboard(page)).toBe('/plugin install react-toolkit@dev-digest-ai-marketplace');

  await page.getByRole('tab', { name: 'In a session' }).press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Shell' })).toBeFocused();
  await page.getByRole('button', { name: 'Copy all' }).click();
  expect(await readClipboard(page)).toBe(
    [
      'claude plugin marketplace add https://github.com/VilOstreiko/dev-digest-ai-marketplace.git',
      'claude plugin install react-toolkit@dev-digest-ai-marketplace',
      'claude plugin install shared-standards@dev-digest-ai-marketplace',
    ].join('\n'),
  );

  await page.getByRole('tab', { name: 'Team project' }).click();
  await page.getByRole('switch', { name: 'Auto-update' }).click();
  await page.getByRole('button', { name: 'Copy settings' }).click();
  const settings = JSON.parse(await readClipboard(page));
  expect(settings.extraKnownMarketplaces['dev-digest-ai-marketplace'].autoUpdate).toBe(true);
  expect(Object.keys(settings.enabledPlugins)).toHaveLength(2);
  await page.getByRole('button', { name: 'Copy all commands for teammates' }).click();
  expect(await readClipboard(page)).toContain('claude plugin marketplace add https://');

  await page.getByRole('button', { name: 'Copy link' }).click();
  expect(await readClipboard(page)).toMatch(/\/dev-digest-ai-marketplace\/bundle\?plugins=react-toolkit,shared-standards$/);
});

test('a shared bundle replaces the own one only on request', async ({ page }) => {
  await page.goto('plugins/workbench');
  await page.getByRole('button', { name: 'Add to bundle' }).click();
  await page.goto('bundle?plugins=react-toolkit,nope,shared-standards');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Shared bundle');
  await expect(page.getByRole('alert')).toContainText('nope');
  await expect(bundleLink(page)).toHaveText('Bundle (1)');

  await page.getByRole('button', { name: 'Use this bundle' }).click();
  await expect(page).toHaveURL(/\/bundle$/);
  await expect(bundleLink(page)).toHaveText('Bundle (2)');
  await page.getByRole('button', { name: 'Remove React Toolkit' }).click();
  await page.reload();
  await expect(bundleLink(page)).toHaveText('Bundle (1)');
  await expect(page.getByRole('main').getByRole('link', { name: 'Shared Standards' })).toBeVisible();
});

test("What's new lists every release and links to the feed", async ({ page, request }) => {
  await page.goto('whats-new');
  await expect(page.getByRole('main').getByRole('listitem').filter({ has: page.locator('time') })).toHaveCount(8);
  const href = await page.getByRole('link', { name: /^Subscribe/ }).getAttribute('href');
  const response = await request.get(new URL(href!, page.url()).href);
  expect(await response.text()).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
});

test('Get started uses the first plugin of the catalog', async ({ page }) => {
  await page.goto('get-started');
  await page.getByRole('button', { name: 'Copy the install command' }).click();
  expect(await readClipboard(page)).toBe(
    '/plugin install react-toolkit --marketplace https://github.com/VilOstreiko/dev-digest-ai-marketplace.git',
  );
});
