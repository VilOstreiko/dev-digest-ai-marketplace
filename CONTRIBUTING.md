# Contributing

You need Node.js 22 or later and the [Claude Code CLI](https://code.claude.com/docs/en/setup).

## Add a plugin

1. Create `plugins/<name>/` with at least `.claude-plugin/plugin.json` and `README.md`. See [Plugin guidelines](docs/PLUGIN-GUIDELINES.md) for the layout and the manifest.

2. Add an entry to `plugins` in `.claude-plugin/marketplace.json`:

   ```json
   {
     "name": "my-plugin",
     "source": "./plugins/my-plugin",
     "description": "What the plugin does"
   }
   ```

   The name must match the folder and `plugin.json`. Don't set `version` here.

3. Try the plugin in a session:

   ```bash
   claude --plugin-dir ./plugins/my-plugin
   ```

4. Run the checks:

   ```bash
   npm ci
   npm run validate
   ```

## Change a plugin

Raise `version` in its `plugin.json` in the same pull request, even for a small fix. Otherwise users keep their old copy. [Releases](docs/RELEASES.md#choose-the-version) explains which number to raise.

To check this locally the way pull requests do:

```bash
git fetch origin
BASE_REF=origin/master npm run validate
```

Before you rename or remove a plugin, read [Rename or remove a plugin](docs/RELEASES.md#rename-or-remove-a-plugin).

## Open a pull request

- Keep one plugin per pull request where you can.
- Write the title as a [Conventional Commit](https://www.conventionalcommits.org/en/v1.0.0/), for example `feat(my-plugin): add a review skill`.
- Say what the plugin runs on the user's machine: hooks, MCP servers and scripts.

Two checks run on every pull request:

| Check | What it does |
| :- | :- |
| `validate` | Runs `npm run validate`: manifests, names, versions, skill and agent frontmatter |
| `secrets` | Scans the git history for credentials with [Gitleaks](https://github.com/gitleaks/gitleaks) |

A reviewer then goes through the [review checklist](docs/SECURITY.md#review-checklist). After the merge, a maintainer [tags the release](docs/RELEASES.md#release-a-plugin).
