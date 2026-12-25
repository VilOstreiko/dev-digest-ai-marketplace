import config from '../../site.config.json' with { type: 'json' };

export const REPOSITORY = config.repository;
export const REPOSITORY_URL = `https://github.com/${config.repository}`;

export function toRepositoryFile(path: string): string {
  return `${REPOSITORY_URL}/blob/${config.branch}/${path}`;
}
