import type { Catalog } from './catalog.ts';

type Marketplace = Catalog['marketplace'];

export const MINIMUM_VERSION = '2.1.275';

export const toInstallCommand = ({ repository }: Marketplace, plugin: string) =>
  `/plugin install ${plugin} --marketplace ${repository}`;

export const toSessionCommands = ({ name, repository }: Marketplace, plugins: string[]) => [
  `/plugin marketplace add ${repository}`,
  ...plugins.map((plugin) => `/plugin install ${plugin}@${name}`),
];

export const toShellCommands = (marketplace: Marketplace, plugins: string[]) =>
  toSessionCommands(marketplace, plugins).map((command) => command.replace('/', 'claude '));

export const toUpdateCommand = ({ name }: Marketplace, plugin: string) =>
  `claude plugin update ${plugin}@${name}`;

export const toProjectCommands = ({ name }: Marketplace, plugins: string[]) =>
  plugins.map((plugin) => `claude plugin install ${plugin}@${name} --scope project`);

export function toProjectSettings(
  { name, repository }: Marketplace,
  plugins: string[],
  autoUpdate: boolean,
): string {
  const settings = {
    extraKnownMarketplaces: {
      [name]: {
        source: { source: 'github', repo: repository },
        ...(autoUpdate && { autoUpdate: true }),
      },
    },
    enabledPlugins: Object.fromEntries(plugins.map((plugin) => [`${plugin}@${name}`, true])),
  };
  return JSON.stringify(settings, null, 2);
}
