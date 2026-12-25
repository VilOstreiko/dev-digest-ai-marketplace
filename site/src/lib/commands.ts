import type { Catalog } from './catalog';

type Marketplace = Catalog['marketplace'];

export const MINIMUM_VERSION = '2.1.275';

export const toInstallCommand = ({ repository }: Marketplace, plugin: string) =>
  `/plugin install ${plugin} --marketplace ${repository}`;
