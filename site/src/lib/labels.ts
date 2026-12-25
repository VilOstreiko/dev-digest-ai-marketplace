import type { ArtifactType, OtherComponent } from './catalog.ts';

export const TYPE_LABELS: Record<ArtifactType, { one: string; many: string }> = {
  plugin: { one: 'Plugin', many: 'Plugins' },
  skill: { one: 'Skill', many: 'Skills' },
  agent: { one: 'Agent', many: 'Agents' },
  command: { one: 'Command', many: 'Commands' },
  hook: { one: 'Hook', many: 'Hooks' },
  mcp: { one: 'MCP server', many: 'MCP servers' },
};

export const OTHER_LABELS: Record<OtherComponent['kind'], string> = {
  mod: 'Mod',
  lsp: 'LSP server',
  monitor: 'Monitor',
  'output-style': 'Output style',
  theme: 'Theme',
  workflow: 'Workflow',
};

export function formatDate(date: string): string {
  return date.slice(0, 10);
}

export function pluralize(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
