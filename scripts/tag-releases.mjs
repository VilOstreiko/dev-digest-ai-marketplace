import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parseArgs } from 'node:util';

const VERSION = /^\d+\.\d+\.\d+$/;

const { values } = parseArgs({ options: { push: { type: 'boolean' } } });

function git(...args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`git ${args.join(' ')}: ${result.stderr.trim()}`);
  return result.stdout.trim();
}

const released = new Set(
  git('ls-remote', '--tags', 'origin')
    .split('\n')
    .map((line) => line.split('refs/tags/')[1]),
);

let created = 0;
for (const name of readdirSync('plugins')) {
  const manifestPath = `plugins/${name}/.claude-plugin/plugin.json`;
  if (!existsSync(manifestPath)) continue;
  const { version } = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (!VERSION.test(version ?? '')) throw new Error(`${manifestPath}: "version" must be MAJOR.MINOR.PATCH`);

  const tag = `${name}--v${version}`;
  if (released.has(tag)) continue;

  const commit = git('log', '-1', '--first-parent', '--format=%H', '--', `plugins/${name}`);
  console.log(`${values.push ? 'Tagging' : 'Would tag'} ${tag} at ${commit.slice(0, 7)}`);
  created += 1;
  if (!values.push) continue;
  git('tag', '--annotate', '--force', '--message', `${name} ${version}`, tag, commit);
  git('push', 'origin', `refs/tags/${tag}`);
}
if (created === 0) console.log('Every plugin version is tagged');
