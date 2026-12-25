import { listArtifacts, toArtifactPath, type Artifact, type Catalog } from './catalog.ts';
import { TYPE_LABELS } from './labels.ts';

export const SITE_NAME = 'Dev Digest AI Marketplace';

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
}

export const PAGES = {
  home: {
    path: '/',
    title: SITE_NAME,
    description:
      'Find Claude Code plugins, skills, agents, commands, hooks and MCP servers, see what they run and copy the install command.',
  },
  search: {
    path: '/search',
    title: `Search · ${SITE_NAME}`,
    description: 'Search every plugin, skill, agent, command, hook and MCP server in the marketplace.',
  },
  whatsNew: {
    path: '/whats-new',
    title: `What's new · ${SITE_NAME}`,
    description: 'Plugin releases in the marketplace, newest first.',
  },
  getStarted: {
    path: '/get-started',
    title: `Get started · ${SITE_NAME}`,
    description: 'Install a plugin with one command, browse the marketplace and keep plugins updated.',
  },
  bundle: {
    path: '/bundle',
    title: `Bundle · ${SITE_NAME}`,
    description: 'Collect plugins and copy the setup for all of them at once.',
  },
} satisfies Record<string, RouteMeta>;

export function describeArtifact(artifact: Artifact): RouteMeta {
  const { type, displayName, plugin, description } = artifact;
  const label = TYPE_LABELS[type].one;
  const owner = type === 'plugin' ? label : `${label} in ${plugin}`;
  return {
    path: toArtifactPath(artifact),
    title: `${displayName} · ${owner} · ${SITE_NAME}`,
    description: description || `${displayName}, ${owner}`,
  };
}

export function describeRoutes(catalog: Catalog): RouteMeta[] {
  return [...Object.values(PAGES), ...listArtifacts(catalog).map(describeArtifact)];
}
