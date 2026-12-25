import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { listFiles, resolveInside } from './files.mjs';
import { readFrontmatter, readJson } from './marketplace.mjs';
import { slugify, toCommand, toPlainText, toToolList, truncate } from './text.mjs';

const HOOKS = 'hooks/hooks.json';
const SKILL = /^skills\/([^/]+)\/SKILL\.md$/;

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isDisabled = (value) => ['false', 'no', 'off', '0'].includes(String(value).toLowerCase());
const isRemote = (server) => typeof server.url === 'string';

export function readComponent(path, { required }) {
  const { data, body } = readFrontmatter(path);
  if (data === null) {
    if (required || /^---\r?\n/.test(body)) throw new Error(`${path}: missing YAML frontmatter`);
    return { data: {}, body };
  }
  if (!isObject(data)) throw new Error(`${path}: frontmatter must be a set of fields`);
  return { data, body };
}

function readDescription(data, body) {
  if (typeof data.description === 'string' && data.description.trim()) {
    return data.description.trim();
  }
  const line = body.split('\n').find((text) => text.trim()) ?? '';
  return truncate(toPlainText(line), 200);
}

function describeHandler(handler) {
  switch (handler.type) {
    case 'http':
      return { action: 'POST', command: String(handler.url) };
    case 'mcp_tool':
      return { action: 'MCP tool', command: `${handler.server} · ${handler.tool}` };
    case 'prompt':
      return { action: 'Prompt', command: String(handler.prompt) };
    case 'agent':
      return { action: 'Agent', command: String(handler.prompt) };
    default:
      return { action: 'Command', command: toCommand(handler) };
  }
}

function readHookGroups(hooks, path) {
  if (hooks === undefined) return [];
  if (!isObject(hooks)) throw new Error(`${path}: "hooks" must be an object`);
  const groups = new Map();
  for (const [event, matchers] of Object.entries(hooks)) {
    if (!Array.isArray(matchers)) throw new Error(`${path}: "${event}" must be an array`);
    for (const { matcher = '', hooks: handlers = [] } of matchers) {
      const name = matcher && matcher !== '*' ? `${event} · ${matcher}` : event;
      const group = groups.get(name) ?? { name, event, matcher, handlers: [] };
      group.handlers.push(...handlers);
      groups.set(name, group);
    }
  }
  return [...groups.values()];
}

function readInlineCommands(body) {
  const inline = [...body.matchAll(/(?:^|\s)!`([^`]+)`/g)];
  const blocks = [...body.matchAll(/^```!\s*\n([\s\S]*?)\n\s*```/gm)];
  return [...inline, ...blocks]
    .sort((a, b) => a.index - b.index)
    .map((match) => match[1].trim());
}

export function readPlugin(root, manifest, links) {
  const files = listFiles(root);
  const label = manifest.name;
  const artifacts = [];
  const other = [];
  const runs = { machine: [], network: [], preapproved: [], agentTools: [] };
  const slugs = new Set();

  const at = (file) => `${root}/${file}`;
  const locate = (file) => ({ path: at(file), sourceUrl: links.blob(resolveInside(at(file))) });
  const matching = (pattern) => files.filter((file) => pattern.test(file));

  function add(type, name, file, fields) {
    const base = slugify(name);
    let slug = base;
    for (let index = 2; slugs.has(`${type}/${slug}`); index += 1) slug = `${base}-${index}`;
    slugs.add(`${type}/${slug}`);
    artifacts.push({
      id: `${type}:${label}/${name}`,
      type,
      name,
      displayName: name,
      slug,
      plugin: label,
      ...fields,
      ...locate(file),
    });
  }

  function addHookRuns(groups, file, owner) {
    for (const { event, matcher, handlers } of groups) {
      for (const handler of handlers) {
        const { action, command } = describeHandler(handler);
        const run = { kind: 'hook', label: event, matcher, action, command, owner, auto: true };
        runs.machine.push({ ...run, ...locate(file) });
        if (handler.type === 'http') {
          runs.network.push({ kind: 'http-hook', label: event, target: command, ...locate(file) });
        }
      }
    }
  }

  function addDocument(type, name, file, extraText = '') {
    const { data, body } = readComponent(at(file), { required: type !== 'command' });
    const finalName = typeof data.name === 'string' && data.name.trim() && type !== 'command'
      ? [...name.split(':').slice(0, -1), data.name.trim()].join(':')
      : name;
    const tools = toToolList(type === 'agent' ? data.tools : data['allowed-tools']);
    const invocation = type === 'agent' ? `@agent-${label}:${finalName}` : `/${label}:${finalName}`;
    const callable = type === 'agent' || !isDisabled(data['user-invocable']);
    add(type, finalName, file, {
      description: readDescription(data, body),
      invocation: callable ? invocation : undefined,
      tools: tools.length > 0 ? tools : undefined,
      contentUrl: links.content(label, file),
      content: readFileSync(at(file), 'utf8'),
      text: `${toPlainText(body)} ${extraText}`.trim(),
    });
    if (type === 'agent') {
      const disallowed = toToolList(data.disallowedTools);
      if (tools.length + disallowed.length > 0) {
        runs.agentTools.push({ name: finalName, tools, disallowed, ...locate(file) });
      }
      return;
    }
    if (tools.length > 0) {
      runs.preapproved.push({ type, name: finalName, tools, ...locate(file) });
    }
    addHookRuns(readHookGroups(data.hooks, at(file)), file, finalName);
    for (const command of readInlineCommands(body)) {
      const run = { kind: 'inline', label: finalName, action: 'Command', command, auto: false };
      runs.machine.push({ ...run, ...locate(file) });
    }
  }

  const skills = matching(SKILL);
  for (const file of skills) {
    const folder = posix.dirname(file);
    const extra = files
      .filter((item) => item.startsWith(`${folder}/`) && item.endsWith('.md') && item !== file)
      .map((item) => toPlainText(readFileSync(at(item), 'utf8')));
    addDocument('skill', file.match(SKILL)[1], file, extra.join(' '));
  }
  if (files.includes('SKILL.md') && !files.some((file) => file.startsWith('skills/'))) {
    addDocument('skill', label, 'SKILL.md');
  }
  for (const [type, pattern] of [
    ['agent', /^agents\/(.+)\.md$/],
    ['command', /^commands\/(.+)\.md$/],
  ]) {
    for (const file of matching(pattern)) {
      addDocument(type, file.match(pattern)[1].replaceAll('/', ':'), file);
    }
  }

  if (files.includes(HOOKS)) {
    const config = readJson(at(HOOKS));
    const groups = readHookGroups(config.hooks, at(HOOKS));
    for (const { name, event, matcher, handlers } of groups) {
      const actions = handlers.map(describeHandler).map(({ action, command }) => `${action}: ${command}`);
      const scope = matcher && matcher !== '*' ? ` for ${matcher}` : '';
      add('hook', name, HOOKS, {
        description: truncate(`Runs on ${event}${scope}. ${actions.join('; ')}`, 240),
        config: { [event]: [{ matcher: matcher || undefined, hooks: handlers }] },
        text: `${event} ${matcher} ${actions.join(' ')}`,
      });
    }
    addHookRuns(groups, HOOKS);
    for (const module of config.modules ?? []) {
      const file = posix.normalize(`hooks/${module}`);
      const place = files.includes(file) ? file : HOOKS;
      const run = { kind: 'mod', label: 'Mod', action: 'Module', command: file, auto: true };
      runs.machine.push({ ...run, ...locate(place) });
      other.push({ kind: 'mod', name: posix.basename(file), ...locate(place) });
    }
  }

  if (files.includes('.mcp.json')) {
    const config = readJson(at('.mcp.json'));
    for (const [name, server] of Object.entries(config.mcpServers ?? config)) {
      const place = locate('.mcp.json');
      const target = isRemote(server) ? server.url : toCommand(server);
      add('mcp', name, '.mcp.json', {
        description: `${isRemote(server) ? 'Remote' : 'Local'} MCP server: ${truncate(target, 200)}`,
        config: { [name]: server },
        text: `${name} ${target}`,
      });
      if (isRemote(server)) runs.network.push({ kind: 'mcp', label: name, target, ...place });
      else {
        const run = { kind: 'mcp', label: name, action: 'MCP server', command: target, auto: true };
        runs.machine.push({ ...run, ...place });
      }
    }
  }

  if (files.includes('.lsp.json')) {
    for (const [name, server] of Object.entries(readJson(at('.lsp.json')))) {
      const place = locate('.lsp.json');
      const command = toCommand(server);
      const run = { kind: 'lsp', label: name, action: 'LSP server', command, auto: true };
      runs.machine.push({ ...run, ...place });
      other.push({ kind: 'lsp', name, ...place });
    }
  }

  if (files.includes('monitors/monitors.json')) {
    for (const { name, command, when } of readJson(at('monitors/monitors.json'))) {
      const place = locate('monitors/monitors.json');
      const run = { kind: 'monitor', label: name, matcher: when, action: 'Monitor', command, auto: true };
      runs.machine.push({ ...run, ...place });
      other.push({ kind: 'monitor', name, ...place });
    }
  }

  for (const [kind, pattern] of [
    ['output-style', /^output-styles\/(.+)\.md$/],
    ['theme', /^themes\/(.+)\.json$/],
    ['workflow', /^workflows\/(.+)\.js$/],
  ]) {
    for (const file of matching(pattern)) {
      other.push({ kind, name: file.match(pattern)[1], ...locate(file) });
    }
  }

  for (const file of matching(/^(skills\/[^/]+\/)?scripts\//)) {
    runs.machine.push({ kind: 'script', label: file, action: 'Script', auto: false, ...locate(file) });
  }
  for (const host of manifest.network?.hosts ?? []) {
    const file = '.claude-plugin/plugin.json';
    runs.network.push({ kind: 'declared', label: 'network.hosts', target: host, ...locate(file) });
  }

  const readme = existsSync(at('README.md')) ? readFileSync(at('README.md'), 'utf8') : undefined;
  return { artifacts, other, runs, readme };
}
