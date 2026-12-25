export const ARTIFACT_TYPES = ['plugin', 'skill', 'agent', 'command', 'hook', 'mcp'] as const;

export type ArtifactType = (typeof ARTIFACT_TYPES)[number];

export interface Artifact {
  id: string;
  type: ArtifactType;
  name: string;
  displayName: string;
  slug?: string;
  description: string;
  plugin: string;
  version?: string;
  updated?: string;
  author?: string;
  keywords: string[];
  invocation?: string;
  tools?: string[];
  path?: string;
  sourceUrl?: string;
  contentUrl?: string;
  config?: unknown;
}

interface Located {
  path: string;
  sourceUrl: string;
}

export interface MachineRun extends Located {
  kind: 'hook' | 'mod' | 'mcp' | 'lsp' | 'monitor' | 'inline' | 'script';
  label: string;
  matcher?: string;
  action: string;
  command?: string;
  owner?: string;
  auto: boolean;
}

export interface NetworkRun extends Located {
  kind: 'mcp' | 'http-hook' | 'declared';
  label: string;
  target: string;
}

export interface PreapprovedTools extends Located {
  type: ArtifactType;
  name: string;
  tools: string[];
}

export interface AgentTools extends Located {
  name: string;
  tools: string[];
  disallowed: string[];
}

export interface Runs {
  machine: MachineRun[];
  network: NetworkRun[];
  preapproved: PreapprovedTools[];
  agentTools: AgentTools[];
}

export interface Dependency {
  name: string;
  version?: string;
  marketplace?: string;
  internal: boolean;
}

export interface OtherComponent extends Located {
  kind: 'mod' | 'lsp' | 'monitor' | 'output-style' | 'theme' | 'workflow';
  name: string;
}

export interface Plugin extends Artifact {
  type: 'plugin';
  license?: string;
  external?: boolean;
  compatibility?: string;
  dependencies?: Dependency[];
  runsCode?: boolean;
  runs?: Runs;
  other?: OtherComponent[];
}

export interface Catalog {
  schemaVersion: number;
  commit: string;
  marketplace: {
    name: string;
    description?: string;
    owner?: string;
    repository: string;
    url: string;
  };
  counts: Record<ArtifactType, number>;
  plugins: Plugin[];
  artifacts: Artifact[];
}

export interface Release {
  plugin: string;
  version: string;
  date: string;
  commit: string;
  first: boolean;
  summary: string;
  text?: string;
  commits?: string[];
}

export interface SearchDocument {
  id: string;
  text: string;
}

export function listArtifacts({ plugins, artifacts }: Catalog): Artifact[] {
  return [...plugins, ...artifacts];
}

export function toArtifactPath({ type, plugin, slug }: Artifact): string {
  const root = `/plugins/${encodeURIComponent(plugin)}`;
  return type === 'plugin' ? root : `${root}/${type}/${encodeURIComponent(slug ?? '')}`;
}
