import { expect, test } from '@playwright/test';

test('a direct link to a skill opens its documentation', async ({ page }) => {
  await page.goto('plugins/react-toolkit/skill/refactor-component');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('refactor-component');
  await expect(page.getByText('/react-toolkit:refactor-component', { exact: true })).toBeVisible();
  await expect(page.getByText('Installs the whole React Toolkit plugin.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Refactor a component' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'patterns' })).toHaveAttribute(
    'href',
    /^https:\/\/github\.com\/VilOstreiko\/dev-digest-ai-marketplace\/blob\/.+\/plugins\/react-toolkit\/skills\/refactor-component\/.+\.md$/,
  );
  await page.getByRole('navigation', { name: 'Breadcrumbs' }).getByRole('link', { name: 'React Toolkit' }).click();
  await expect(page).toHaveURL(/\/plugins\/react-toolkit$/);
});

test('a plugin page shows what the plugin runs, its README and changelog', async ({ page }) => {
  await page.goto('plugins/react-toolkit');
  const runs = page.getByRole('region', { name: 'What it runs' });
  await expect(runs.getByText('"${CLAUDE_PLUGIN_ROOT}/scripts/format.sh"')).toBeVisible();
  await expect(runs.getByText('git diff --name-only origin/main')).toBeVisible();
  await expect(runs.getByText('Bash(npm run lint *)')).toBeVisible();
  await expect(page.getByRole('region', { name: 'README' }).getByRole('heading').nth(1)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Changelog' }).getByText('v1.2.0')).toBeVisible();
});

test('a plugin that runs nothing says so without calling itself safe', async ({ page }) => {
  await page.goto('plugins/shared-standards');
  await expect(page.getByText('No hooks, servers or scripts found')).toBeVisible();
  await expect(page.getByText(/\bsafe\b/i)).toHaveCount(0);
});

test('an external plugin explains that its contents are elsewhere', async ({ page }) => {
  await page.goto('plugins/hosted-elsewhere');
  await expect(page.getByText('Contents are hosted elsewhere and not listed here')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'What it runs' })).toHaveCount(0);
});

test('a server without a document shows its configuration', async ({ page }) => {
  await page.goto('plugins/postgres-inspector/mcp/postgres');
  await expect(page.getByRole('region', { name: 'Configuration' })).toContainText('server.mjs');
});

test('untrusted Markdown runs nothing', async ({ page }) => {
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });
  for (const path of ['plugins/untrusted-markdown', 'plugins/untrusted-markdown/skill/code-review']) {
    await page.goto(path);
    const document = page.getByRole('region', { name: /README|Documentation/ });
    await expect(document).not.toContainText('Loading…');
    await expect(document.locator('p').first()).toBeVisible();
    await expect(document.locator('script, iframe, [onerror], [onclick]')).toHaveCount(0);
    await expect(document.locator('a[href^="javascript:" i], a[href=""]')).toHaveCount(0);
    await expect(document.getByText('hidden note')).toHaveCount(0);
    for (const text of await document.getByText('Click me').all()) await text.click();
    expect(await page.evaluate(() => '__untrusted' in window)).toBe(false);
  }
  expect(dialogs).toEqual([]);
});

test('unknown plugins and artifacts show the not found page', async ({ page }) => {
  for (const path of ['plugins/nope', 'plugins/react-toolkit/skill/nope']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/not found/i);
  }
});
