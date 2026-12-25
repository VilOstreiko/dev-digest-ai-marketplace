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

test('a Mermaid block is drawn and loads its code only where it is needed', async ({ page }) => {
  const scripts: string[] = [];
  page.on('response', (response) => {
    if (new URL(response.url()).pathname.endsWith('.js')) scripts.push(response.url());
  });
  await page.goto('plugins/shared-standards');
  await expect(page.getByRole('region', { name: 'README' }).locator('p').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  const withoutDiagram = new Set(scripts);

  await page.goto('plugins/react-toolkit');
  const diagram = page.getByRole('region', { name: 'Diagram' });
  await expect(diagram.locator('svg')).toContainText('Large component?');
  expect(new Set(scripts).size).toBeGreaterThan(withoutDiagram.size + 5);
  expect(withoutDiagram.size).toBeLessThan(10);

  const node = diagram.locator('svg .node rect').first();
  const paint = () => node.evaluate((element) => getComputedStyle(element).fill);
  const dark = await paint();
  await page.getByRole('banner').getByRole('button', { name: /theme/i }).click();
  await expect.poll(paint).not.toBe(dark);

  await page.getByText('Diagram source').click();
  await expect(page.getByText('A[Audit] -->|problems| B{Large component?}')).toBeVisible();
});

test('a diagram that fails to draw or to load stays as text', async ({ page }) => {
  await page.goto('plugins/untrusted-markdown');
  const readme = page.getByRole('region', { name: 'README' });
  await expect(readme.locator('svg')).toHaveCount(1);
  await expect(readme.locator('pre:visible')).toHaveText(/^flowchart LR\s+A --$/);

  await page.goto('plugins/shared-standards');
  await page.waitForLoadState('networkidle');
  await page.route('**/assets/dist-*.js', (route) => route.abort());
  const failure = page.waitForEvent('requestfailed');
  await page.goto('plugins/react-toolkit');
  await failure;
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('A[Audit] -->|problems| B{Large component?}')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Diagram' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Usage' })).toBeVisible();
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
    if (!path.includes('/skill/')) await expect(document.locator('svg')).toContainText('onerror');
    await expect(document.locator('script, iframe, [onerror], [onclick]')).toHaveCount(0);
    await expect(document.locator('[href^="javascript:" i], a[href=""]')).toHaveCount(0);
    await expect(document.getByText('hidden note')).toHaveCount(0);
    const targets = document.getByText('Click me').filter({ visible: true });
    for (const text of await targets.all()) await text.click();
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
