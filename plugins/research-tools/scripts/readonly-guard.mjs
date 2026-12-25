import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { gitSubcommand, parseCommand, readHookInput } from './shell.mjs';

const { values } = parseArgs({
  options: { agent: { type: 'string', multiple: true }, checks: { type: 'boolean' } },
});

const READERS = new Set(
  'cat cd cmp cut diff echo egrep fgrep file find grep head jq ls pwd rg sed sort stat tail tr true wc'.split(' '),
);
const GIT_READERS = new Set(
  'blame cat-file describe diff grep log ls-files ls-tree merge-base rev-list rev-parse shortlog show status'.split(' '),
);
const GIT_BRANCH_FLAGS = new Set(['--show-current', '--list', '-a', '--all', '-r', '-v', '-vv']);
const FORBIDDEN_ARGS = {
  find: /^-(delete|exec|execdir|ok|okdir|fprint|fprint0|fprintf|fls)$/,
  git: /^(--output|--ext-diff|--open-files-in-pager|-O)/,
  rg: /^--(pre|hostname-bin)/,
  sort: /^(-[a-zA-Z]*o|--output|--compress-program)/,
};
const SECRET = /(^|\/)(\.env(\.(?!example$|sample$|template$)[\w.-]+)?|secrets\.json|credentials(\.json)?|id_(rsa|ed25519|ecdsa)|[^/]*\.(pem|p12|pfx))$/;
const RUNNERS = new Set(['npm', 'pnpm', 'yarn', 'bun']);
const RUNNER_VALUE_OPTIONS = new Set(['-C', '--dir', '--cwd', '--prefix', '--filter', '-F', '-w', '--workspace']);
const CHECK_SCRIPT = /^(test|tests|unit|integration|typecheck|type-check|types|tsc|lint|check|checks|verify|arch|depcruise)([:_-][\w:-]+)?$/;
const WRITING_NAME = /(fix|write|update|baseline|watch|generate)/;
const WRITING_ARG = /^(-u|--fix.*|--write|--update.*|--test-update.*|--watch.*|--init.*|--output-file.*|--outputFile.*)$/;
const TOOLS = {
  biome: (args) => /^(check|lint|ci)$/.test(args[0]),
  cargo: (args) => /^(test|check|clippy)$/.test(args[0]),
  depcruise: () => true,
  dotnet: (args) => args[0] === 'test',
  eslint: () => true,
  go: (args) => /^(test|vet)$/.test(args[0]),
  gradlew: (args) => /^(test|check)$/.test(args[0]),
  jest: () => true,
  make: (args) => args.length === 1 && CHECK_SCRIPT.test(args[0]),
  mvn: (args) => args.includes('test'),
  mypy: () => true,
  node: (args) => args[0] === '--test',
  pytest: () => true,
  python: (args) => args[0] === '-m' && args[1] === 'pytest',
  python3: (args) => args[0] === '-m' && args[1] === 'pytest',
  ruff: (args) => args[0] === 'check',
  tsc: (args) => args.includes('--noEmit'),
  vitest: (args) => args[0] === 'run',
};

function block(reason) {
  process.stderr.write(`readonly-guard: blocked: ${reason}. This agent is read-only; report what you need instead.\n`);
  process.exit(2);
}

function isTool(words) {
  const name = words[0]?.split('/').at(-1);
  return Object.hasOwn(TOOLS, name) && TOOLS[name](words.slice(1));
}

function isCheck(words) {
  if (words.some((word) => WRITING_ARG.test(word))) return false;
  if (words[0] === 'npx') return /^--no(-install)?$/.test(words[1]) && isTool(words.slice(2));
  if (!RUNNERS.has(words[0])) return isTool(words);
  let i = 1;
  while (words[i]?.startsWith('-')) i += RUNNER_VALUE_OPTIONS.has(words[i]) ? 2 : 1;
  if (words[i] === 'exec') return isTool(words.slice(words[i + 1] === '--' ? i + 2 : i + 1));
  if (words[i] === 'run') i++;
  while (words[i]?.startsWith('-')) i++;
  return CHECK_SCRIPT.test(words[i] ?? '') && !WRITING_NAME.test(words[i]);
}

function isRead(words) {
  const [name, ...args] = words;
  if (args.some((arg) => FORBIDDEN_ARGS[name]?.test(arg))) return false;
  if (name === 'sed') return args[0] === '-n' && /^\d+(,(\d+|\$))?p$/.test(args[1] ?? '');
  const git = gitSubcommand(words);
  if (!git) return READERS.has(name);
  if (git.name === 'branch') return git.args.every((arg) => GIT_BRANCH_FLAGS.has(arg));
  return GIT_READERS.has(git.name);
}

export function checkReadOnly(command, { checks = false } = {}) {
  const parsed = parseCommand(command);
  if (parsed.substitution) return 'command substitution is not allowed';
  if (parsed.writes) return 'output redirection is not allowed';
  if (parsed.segments.length === 0) return 'the command is empty';
  for (const segment of parsed.segments) {
    const words = segment.slice(segment.findIndex((word) => !/^(CI|NO_COLOR|FORCE_COLOR)=\w*$/.test(word)));
    const secret = words.find((word) => SECRET.test(word.split(':').at(-1)));
    if (secret) return `${secret} may hold secrets`;
    if (!isRead(words) && !(checks && isCheck(words))) {
      return `"${words.join(' ')}" is not on the read-only allowlist`;
    }
  }
  return null;
}

if (values.agent) {
  const input = readHookInput(readFileSync);
  if (values.agent.includes(input.agent_type) && input.tool_name === 'Bash') {
    const reason = checkReadOnly(String(input.tool_input?.command ?? ''), values);
    if (reason) block(reason);
  }
}
