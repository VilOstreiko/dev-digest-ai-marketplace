const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const INVALID = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const escape = (value) => String(value).replace(INVALID, '').replace(/[&<>"']/g, (sign) => ENTITIES[sign]);

function toEntry({ plugin, version, date, commit, first, text, commits }, { siteUrl, repositoryUrl, labels }) {
  const content = text ?? commits.map((title) => `- ${title}`).join('\n');
  return `  <entry>
    <id>${escape(`${repositoryUrl}/commit/${commit}#${plugin}`)}</id>
    <title>${escape(`${labels.get(plugin) ?? plugin} ${version}${first ? ' (new)' : ''}`)}</title>
    <link href="${escape(`${siteUrl}plugins/${plugin}`)}"/>
    <updated>${escape(date)}</updated>
    <content type="text">${escape(content)}</content>
  </entry>
`;
}

export function createFeed({ marketplace, plugins, releases, siteUrl, updated }) {
  const labels = new Map(plugins.map(({ name, displayName }) => [name, displayName]));
  const context = { siteUrl, repositoryUrl: marketplace.url, labels };
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${escape(siteUrl)}</id>
  <title>${escape(`${marketplace.name}: releases`)}</title>
  <link href="${escape(`${siteUrl}whats-new`)}"/>
  <link rel="self" type="application/atom+xml" href="${escape(`${siteUrl}feed.xml`)}"/>
  <updated>${escape(releases[0]?.date ?? updated)}</updated>
  <author><name>${escape(marketplace.owner ?? marketplace.name)}</name></author>
${releases.map((release) => toEntry(release, context)).join('')}</feed>
`;
}
