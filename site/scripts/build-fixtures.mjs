import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { createRepository } from '../fixtures/repository.mjs';

const site = join(import.meta.dirname, '..');
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { dist: { type: 'boolean', default: false } },
});

async function run(command, ...args) {
  const { stdout, stderr } = await promisify(execFile)(command, args, { cwd: site });
  process.stdout.write(stdout);
  process.stderr.write(stderr);
}

async function build(name) {
  const folder = join(site, '.fixtures', name);
  const root = createRepository(name, join(folder, 'repository'));
  await run('node', '../scripts/build-catalog.mjs', '--root', root, '--out', join(folder, 'public'));
  if (values.dist) {
    await run('npx', 'vite', 'build', '--mode', `fixture-${name}`, '--logLevel', 'warn');
    await run('node', 'scripts/write-routes.mjs', join(folder, 'dist'));
  }
}

await Promise.all(positionals.map(build));
