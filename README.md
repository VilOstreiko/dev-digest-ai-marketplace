# dev-digest-ai-marketplace

A [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugins/create-marketplace) from Dev Digest AI.

## Plugins

| Plugin | What it gives you | Depends on |
| :- | :- | :- |
| [`sdd-engineering`](plugins/sdd-engineering/README.md) | Spec-driven development: agents that take a feature from an idea to a spec, a plan, tested code and reviews | the three plugins below |
| [`architecture-review`](plugins/architecture-review/README.md) | A read-only agent that checks the architecture of your change | `engineering-paved-path` |
| [`research-tools`](plugins/research-tools/README.md) | A read-only agent that answers a concrete question with evidence | none |
| [`engineering-paved-path`](plugins/engineering-paved-path/README.md) | Twelve skills for React, Next.js, Fastify, Drizzle, Postgres, zod, architecture, testing and security | none |

Not sure where to start? Install `sdd-engineering`; the others come with it. Each plugin has its own README and changelog.

[Browse the catalog](https://vilostreiko.github.io/dev-digest-ai-marketplace/) to search plugins and see what each one runs on your machine.

## Install

Add the marketplace once, then install plugins from it by name:

```
/plugin marketplace add https://github.com/VilOstreiko/dev-digest-ai-marketplace.git
/plugin install sdd-engineering@dev-digest-ai-marketplace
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
