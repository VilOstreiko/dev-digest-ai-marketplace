import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  toProjectCommands,
  toProjectSettings,
  toSessionCommands,
  toShellCommands,
} from '../src/lib/commands.ts';

const marketplace = { name: 'market', repository: 'owner/repo', url: 'https://github.com/owner/repo' };

test('a bundle adds the marketplace once and then every plugin', () => {
  assert.deepEqual(toSessionCommands(marketplace, ['a', 'b']), [
    '/plugin marketplace add https://github.com/owner/repo.git',
    '/plugin install a@market',
    '/plugin install b@market',
  ]);
  assert.deepEqual(toShellCommands(marketplace, ['a']), [
    'claude plugin marketplace add https://github.com/owner/repo.git',
    'claude plugin install a@market',
  ]);
  assert.deepEqual(toProjectCommands(marketplace, ['a']), [
    'claude plugin marketplace add https://github.com/owner/repo.git',
    'claude plugin install a@market --scope project',
  ]);
});

test('project settings enable the plugins and auto-update only on request', () => {
  const expected = {
    extraKnownMarketplaces: { market: { source: { source: 'git', url: 'https://github.com/owner/repo.git' } } },
    enabledPlugins: { 'a@market': true, 'b@market': true },
  };
  assert.deepEqual(JSON.parse(toProjectSettings(marketplace, ['a', 'b'], false)), expected);
  assert.equal(
    JSON.parse(toProjectSettings(marketplace, ['a'], true)).extraKnownMarketplaces.market.autoUpdate,
    true,
  );
});
