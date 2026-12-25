const LABELS = {
  plugin: 'Plugin',
  skill: 'Skill',
  agent: 'Agent',
  command: 'Command',
  hook: 'Hook',
  mcp: 'MCP server',
};

const toLine = (value) => String(value).replace(/\s+/g, ' ').trim();
const escapeLabel = (value) => toLine(value).replace(/[\\[\]]/g, '\\$&');

function toItem({ type, displayName, description, invocation, contentUrl, sourceUrl }, siteUrl) {
  const url = contentUrl ? new URL(encodeURI(contentUrl), siteUrl).href : sourceUrl;
  const name = url ? `[${escapeLabel(displayName)}](${url})` : escapeLabel(displayName);
  const usage = invocation ? ` Use as \`${invocation}\`.` : '';
  return `- ${LABELS[type]} ${name}: ${toLine(description)}${usage}`;
}

export function createLlmsText({ marketplace, plugins, artifacts, siteUrl }) {
  const toInstall = (plugin) => `/plugin install ${plugin} --marketplace ${marketplace.repository}`;
  const sections = plugins.map((plugin) => {
    const items = [plugin, ...artifacts.filter((artifact) => artifact.plugin === plugin.name)];
    return [
      `## ${toLine(plugin.displayName)}`,
      '',
      `Install: \`${toInstall(plugin.name)}\``,
      '',
      ...items.map((item) => toItem(item, siteUrl)),
    ].join('\n');
  });
  const introduction = [
    `# ${marketplace.name}`,
    '',
    ...(marketplace.description ? [`> ${toLine(marketplace.description)}`, ''] : []),
    `A Claude Code plugin marketplace. A plugin can contain skills, agents, commands, hooks and MCP servers, and it is installed as a whole.`,
    '',
    `To install a plugin, run \`${toInstall('<plugin>')}\` in a Claude Code session. It also adds the marketplace and needs Claude Code 2.1.275 or later.`,
    '',
    `Plugins can run code with the user's permissions. Read the code before you install one: ${marketplace.url}`,
    '',
    `All data as JSON: ${new URL('catalog.json', siteUrl).href}`,
  ].join('\n');
  return `${[introduction, ...(sections.length > 0 ? sections : ['There are no plugins yet.'])].join('\n\n')}\n`;
}
