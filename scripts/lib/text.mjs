export function slugify(text) {
  const slug = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'item';
}

export function toPlainText(markdown) {
  return markdown
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^\s*(```|~~~).*$/gm, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, ' ')
    .replace(/\*\*|`|\b__|__\b/g, '')
    .replace(/__|\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(text, limit) {
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

export function toCommand({ command, args = [] }) {
  return [command, ...args]
    .map((part, index) => {
      const text = String(part);
      return index > 0 && (text === '' || /[\s"'$`\\|&;<>()*?]/.test(text))
        ? JSON.stringify(text)
        : text;
    })
    .join(' ');
}

export function toToolList(value) {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value.map(String);
  return String(value).match(/[^\s,(]+(\([^)]*\))?/g) ?? [];
}
