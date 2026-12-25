import type { Catalog } from './catalog.ts';

type Marketplace = Catalog['marketplace'];

export const MINIMUM_VERSION = '2.1.275';

const toAddress = ({ url }: Marketplace) => `${url}.git`;

export const toInstallCommand = (marketplace: Marketplace, plugin: string) =>
  `/plugin install ${plugin} --marketplace ${toAddress(marketplace)}`;

export const toSessionCommands = (marketplace: Marketplace, plugins: string[]) => [
  `/plugin marketplace add ${toAddress(marketplace)}`,
  ...plugins.map((plugin) => `/plugin install ${plugin}@${marketplace.name}`),
];

export const toShellCommands = (marketplace: Marketplace, plugins: string[]) =>
  toSessionCommands(marketplace, plugins).map((command) => command.replace('/', 'claude '));

export const toUpdateCommand = ({ name }: Marketplace, plugin: string) =>
  `claude plugin update ${plugin}@${name}`;

export const toProjectCommands = (marketplace: Marketplace, plugins: string[]) => {
  const [add, ...installs] = toShellCommands(marketplace, plugins);
  return [add, ...installs.map((command) => `${command} --scope project`)];
};

export function toProjectSettings(
  marketplace: Marketplace,
  plugins: string[],
  autoUpdate: boolean,
): string {
  const { name } = marketplace;
  const settings = {
    extraKnownMarketplaces: {
      [name]: {
        source: { source: 'git', url: toAddress(marketplace) },
        ...(autoUpdate && { autoUpdate: true }),
      },
    },
    enabledPlugins: Object.fromEntries(plugins.map((plugin) => [`${plugin}@${name}`, true])),
  };
  return JSON.stringify(settings, null, 2);
}
