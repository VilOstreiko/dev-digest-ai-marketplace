import { existsSync, readFileSync } from 'node:fs';
import { git, readJsonAt } from './marketplace.mjs';
import { toPlainText, truncate } from './text.mjs';

function readHistory(...args) {
  return git('log', '--first-parent', '--format=%H%x1f%cI%x1f%s', ...args)
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [commit, date, title] = line.split('\x1f');
      return { commit, date: new Date(date).toISOString(), title };
    });
}

function readVersionAt(commit, path) {
  try {
    return readJsonAt(commit, path)?.version;
  } catch {
    return undefined;
  }
}

export function readChangelogSection(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const heading = /^##\s+\[?v?([^\]\s]+)\]?(\s|$)/;
  const start = lines.findIndex((line) => line.match(heading)?.[1] === version);
  if (start === -1) return undefined;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^##\s/.test(line) || /^\[[^\]]+\]:\s/.test(line));
  return rest.slice(0, end === -1 ? undefined : end).join('\n').trim() || undefined;
}

export function readReleases(root, plugin) {
  const manifest = `${root}/.claude-plugin/plugin.json`;
  const versions = readHistory('HEAD', '--', manifest).map((entry) => ({
    ...entry,
    version: readVersionAt(entry.commit, manifest),
  }));
  const releases = versions.filter(
    ({ version }, index) => version && version !== versions[index + 1]?.version,
  );
  const path = `${root}/CHANGELOG.md`;
  const changelog = existsSync(path) ? readFileSync(path, 'utf8') : '';

  return releases.map(({ commit, date, version }, index) => {
    const previous = releases[index + 1]?.commit;
    const text = readChangelogSection(changelog, version);
    const range = previous ? `${previous}..${commit}` : commit;
    const commits = text ? undefined : readHistory(range, '--', root).map(({ title }) => title);
    return {
      plugin,
      version,
      date,
      commit,
      first: previous === undefined,
      summary: truncate(text ? toPlainText(text) : commits.join('; '), 200),
      text,
      commits,
    };
  });
}

export function sortReleases(releases) {
  return releases.sort(
    (a, b) => b.date.localeCompare(a.date) || a.plugin.localeCompare(b.plugin),
  );
}
