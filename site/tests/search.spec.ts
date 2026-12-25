import { expect, test } from '@playwright/test';

const INSTALL = '/plugin install react-toolkit --marketplace https://github.com/VilOstreiko/dev-digest-ai-marketplace.git';
const readClipboard = () => navigator.clipboard.readText();

test('goes from a query on Home to a copied command', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('main').getByRole('searchbox').pressSequentially('skill for react refactoring');
  await expect(page).toHaveURL(/\/search\?q=skill\+for\+react\+refactoring$/);
  await expect(page.getByRole('banner').getByRole('searchbox')).toBeFocused();
  await expect(page.getByRole('banner').getByRole('searchbox')).toHaveValue('skill for react refactoring');

  const card = page.getByRole('article').first();
  await expect(card.getByRole('heading')).toHaveText('refactor-component');
  await card.getByRole('button', { name: 'Copy install' }).click();
  await expect(card.getByRole('button', { name: 'Copied ✓' })).toBeVisible();
  await expect(page.getByText('Copied to the clipboard')).toBeVisible();
  expect(await page.evaluate(readClipboard)).toBe(INSTALL);
  await expect(card.getByRole('button', { name: 'Copy install' })).toBeVisible();
});

test('keeps the query, filters and sorting in the URL', async ({ page }) => {
  await page.goto('search?q=react');
  await expect(page.getByRole('banner').getByRole('searchbox')).toHaveValue('react');
  await page.getByRole('button', { name: /^Skills/ }).click();
  await page.getByRole('button', { name: /^Agents/ }).click();
  await page.getByLabel('Sort by').selectOption('name');
  await expect(page).toHaveURL(/q=react&type=skill%2Cagent&sort=name$/);
  await expect(page.getByText('3 artifacts')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: /^Skills/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('article').first().getByRole('heading')).toHaveText('audit-component');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page).toHaveURL(/\?q=react&sort=name$/);
});

test('explains partial matches and empty results', async ({ page }) => {
  await page.goto('search?q=react+kubernetes');
  await expect(page.getByRole('heading', { name: 'Partial matches' })).toBeVisible();
  await page.goto('search?q=рефакторинг');
  await expect(page.getByRole('heading', { name: 'Nothing found' })).toBeVisible();
  await expect(page.getByText('Search works in English')).toBeVisible();
});

test('the palette works by keyboard and returns the focus', async ({ page }) => {
  await page.goto('./');
  const opener = page.getByRole('button', { name: 'open the command palette' });
  await opener.focus();
  await page.keyboard.press('ControlOrMeta+k');
  const palette = page.getByRole('dialog', { name: 'Command palette' });
  const input = palette.getByRole('combobox');
  await expect(input).toBeFocused();
  await expect(palette.getByRole('option')).toHaveCount(8);
  for (let index = 0; index < 5; index += 1) {
    await page.keyboard.press('Tab');
    expect(await palette.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(palette).toBeHidden();
  await expect(opener).toBeFocused();

  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('testing');
  await expect(palette.getByRole('option').first()).toContainText('testing-standards');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(palette).toBeHidden();
  await expect(page).toHaveURL(/\/plugins\/shared-standards\/skill\/testing-standards$/);
});
