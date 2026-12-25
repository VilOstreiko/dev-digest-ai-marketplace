import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

export const CATALOG = '.claude-plugin/marketplace.json';

export function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw result.error;
  return result;
}

export function git(...args) {
  const result = run('git', args);
  if (result.status !== 0) throw new Error(`git ${args.join(' ')}: ${result.stderr.trim()}`);
  return result.stdout;
}

export function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`${path}: ${error.message}`);
  }
}

export function readJsonAt(ref, path) {
  const result = run('git', ['show', `${ref}:./${path}`]);
  return result.status === 0 ? JSON.parse(result.stdout) : null;
}

export function readFrontmatter(path) {
  const text = readFileSync(path, 'utf8');
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!match) return { data: null, body: text };
  try {
    return { data: parse(match[1]) ?? {}, body: text.slice(match[0].length) };
  } catch (error) {
    throw new Error(`${path}: invalid YAML frontmatter: ${error.message}`);
  }
}
