import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FIXTURES = import.meta.dirname;
const START = '2026-01-10T09:00:00Z';
const history = JSON.parse(readFileSync(join(FIXTURES, 'history.json'), 'utf8'));

export function commit(repository, date, message) {
  const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.com',
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.com',
    GIT_COMMITTER_DATE: date,
  };
  const options = { cwd: repository, env, stdio: ['ignore', 'ignore', 'inherit'] };
  if (!existsSync(join(repository, '.git'))) {
    execFileSync('git', ['init', '--quiet', '--initial-branch=master'], options);
  }
  execFileSync('git', ['add', '--all'], options);
  execFileSync('git', ['commit', '--quiet', '--allow-empty', `--message=${message}`], options);
}

export function setVersion(repository, plugin, version) {
  const path = join(repository, 'plugins', plugin, '.claude-plugin/plugin.json');
  const manifest = JSON.parse(readFileSync(path, 'utf8'));
  writeFileSync(path, `${JSON.stringify({ ...manifest, version }, null, 2)}\n`);
}

export function createRepository(name, target) {
  const source = join(FIXTURES, name);
  const steps = name === 'marketplace' ? history : [];
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true, verbatimSymlinks: true });
  for (const { plugin } of steps) {
    rmSync(join(target, 'plugins', plugin), { recursive: true, force: true });
  }
  commit(target, START, 'chore: start the marketplace');
  for (const { date, plugin, version, message } of steps) {
    const folder = join('plugins', plugin);
    cpSync(join(source, folder), join(target, folder), { recursive: true, verbatimSymlinks: true });
    setVersion(target, plugin, version);
    commit(target, date, message);
  }
  return target;
}
