import { readdirSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';

const IGNORED = new Set(['.git', '.DS_Store', 'node_modules']);

export const toPosix = (path) => path.split(sep).join('/');

export function resolveInside(path) {
  let target;
  try {
    target = realpathSync(path);
  } catch (error) {
    throw new Error(`${path}: ${error.code === 'ENOENT' ? 'does not exist' : error.message}`);
  }
  const inside = relative(realpathSync('.'), target);
  if (inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside)) {
    throw new Error(`${path}: points outside the repository`);
  }
  return toPosix(inside);
}

export function listFiles(root, folder = '', parents = []) {
  const current = join(root, folder);
  const target = resolveInside(current);
  if (parents.includes(target)) throw new Error(`${toPosix(current)}: symlink points to its own parent`);
  return readdirSync(current)
    .filter((name) => !IGNORED.has(name))
    .sort()
    .flatMap((name) => {
      const path = folder ? `${folder}/${name}` : name;
      const full = `${root}/${path}`;
      resolveInside(full);
      return statSync(full).isDirectory() ? listFiles(root, path, [...parents, target]) : [path];
    });
}
