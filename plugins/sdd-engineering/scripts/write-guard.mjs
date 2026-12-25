import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, relative, resolve } from 'node:path';
import { checkReadOnly } from './readonly-guard.mjs';
import { gitSubcommand, parseCommand, readHookInput } from './shell.mjs';

const PREFIX = 'sdd-engineering:';
const SPEC = /(^|\/)specs\/.+\.md$/;
const PLAN = /(^|\/)plans\/.+\.md$/;
const TEST = /(^|\/)(tests?|__tests__|__mocks__|__fixtures__|fixtures|e2e|spec)\/|\.(test|spec|stories)\.[cm]?[jt]sx?$|_(test|spec)\.\w+$|(^|\/)test_[^/]+\.py$|(^|\/)conftest\.py$|Tests?\.(java|kt|cs|swift|php)$/;
const TEMP = [tmpdir(), '/tmp', '/private/tmp'];

const GIT_DENIED = {
  push: 'pushing is the user\'s action',
  commit: 'commits are made by the main session',
  reset: 'git reset discards work',
  checkout: 'git checkout can discard work',
  switch: 'the branch is chosen by the main session',
  restore: 'git restore discards work',
  clean: 'git clean deletes files',
  stash: 'the stash is shared between worktrees',
  rebase: 'history is changed only by the user',
  merge: 'merges are made by the user',
};
const WRAPPERS = new Set(['sh', 'bash', 'zsh', 'eval', 'env', 'xargs', 'command', 'nohup', 'time', 'sudo']);
const WRAPPED_DENIED = new RegExp(`\\bgit\\b.*\\b(${Object.keys(GIT_DENIED).join('|')})\\b|\\b(gh|glab)\\s`);
const ADDS_PACKAGE = /^(npm|pnpm|yarn|bun)( -\S+)* (add|(i|install)( -\S+)* [^-\s])/;

function checkWriterBash(profile, command) {
  for (const words of parseCommand(command).segments) {
    const line = words.join(' ');
    if (words[0] === 'gh' || words[0] === 'glab') return 'this agent does not act on the code host';
    if (WRAPPERS.has(words[0]) && WRAPPED_DENIED.test(line)) return `"${line}" hides a command this agent may not run`;
    const denied = words[0] === 'git' && words.slice(1).find((word) => Object.hasOwn(GIT_DENIED, word));
    if (denied && (gitSubcommand(words).name === denied || words[1]?.startsWith('-'))) return GIT_DENIED[denied];
    if (profile === 'test-writer') {
      if (ADDS_PACKAGE.test(line)) return 'adding dependencies is out of scope';
      if (/\b(vitest|jest|test)\b/.test(line) && words.some((word) => /^(-u|--update.*)$/.test(word))) {
        return 'snapshot updates rewrite expectations instead of testing them';
      }
    }
  }
  return null;
}

function checkFile(profile, tool, file, cwd) {
  const root = process.env.CLAUDE_PROJECT_DIR ?? cwd;
  const target = resolve(cwd, file);
  const inside = [root, cwd].map((base) => relative(base, target)).find((path) => path && !path.startsWith('..') && !isAbsolute(path));
  if (inside === undefined) {
    const temporary = profile !== 'spec-creator' && TEMP.some((dir) => target.startsWith(`${dir}/`));
    return temporary ? null : `${file} is outside the project`;
  }
  if (/(^|\/)\.git\//.test(inside)) return 'files under .git are never edited';
  if (profile === 'spec-creator') {
    if (!SPEC.test(inside)) return `${inside} is not a Markdown file in a specs/ folder`;
    if (tool === 'Write' && existsSync(target)) return `${inside} already exists; change it with Edit`;
    return null;
  }
  if (SPEC.test(inside) || PLAN.test(inside)) return `${inside} is a spec or a plan; report the problem instead`;
  if (profile === 'test-writer' && !TEST.test(inside)) return `${inside} is not a test file`;
  return null;
}

function check({ agent_type: agent = '', tool_name: tool, tool_input: args = {}, cwd = process.cwd() }) {
  const profile = agent.startsWith(PREFIX) ? agent.slice(PREFIX.length) : '';
  if (tool === 'Bash') {
    const command = String(args.command ?? '');
    if (profile === 'plan-verifier') return checkReadOnly(command, { checks: true });
    if (profile === 'spec-creator') return checkReadOnly(command);
    if (profile === 'implementer' || profile === 'test-writer') return checkWriterBash(profile, command);
  }
  if ((tool === 'Edit' || tool === 'Write') && ['spec-creator', 'implementer', 'test-writer'].includes(profile)) {
    return checkFile(profile, tool, String(args.file_path ?? ''), cwd);
  }
  return null;
}

const input = readHookInput(readFileSync);
const reason = check(input);
if (reason) {
  process.stderr.write(`${input.agent_type}: blocked: ${reason}. Do not look for another way; say so in your report.\n`);
  process.exit(2);
}
