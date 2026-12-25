# dev-digest-ai-marketplace

A [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugins/create-marketplace) from Dev Digest AI. It has no plugins yet.

[Browse the catalog](https://vilostreiko.github.io/dev-digest-ai-marketplace/) to search plugins and see what each one runs on your machine.

## Install

Add the marketplace once, then install plugins from it by name:

```
/plugin marketplace add VilOstreiko/dev-digest-ai-marketplace
/plugin install <plugin>@dev-digest-ai-marketplace
```

Auto-update is off by default. To turn it on, open `/plugin`, go to **Marketplaces** and select this marketplace. To update by hand or go back to an older version, see [Releases](docs/RELEASES.md#for-users).

On claude.ai and in Cowork you can add this repository as a marketplace yourself. Syncing it through **Organization settings** doesn't work, because that requires a private or internal repository.

Plugins can run code with your user permissions. Read [Security](docs/SECURITY.md) before you install one.

## Contribute

- [CONTRIBUTING.md](CONTRIBUTING.md): how to add or change a plugin
- [Plugin guidelines](docs/PLUGIN-GUIDELINES.md): structure, manifest and dependencies
- [Security](docs/SECURITY.md): permissions, secrets, script review and reporting a vulnerability
- [Releases](docs/RELEASES.md): versions, tags, updates and rollback

## License

[MIT](LICENSE)
