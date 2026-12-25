# Plugin guidelines

Rules marked **CI** are enforced by `npm run validate`. The reviewer checks the rest.

## Structure

```
plugins/my-plugin/
  .claude-plugin/plugin.json
  README.md
  CHANGELOG.md
  skills/<skill>/SKILL.md
  agents/<agent>.md
  hooks/hooks.json
  .mcp.json
  scripts/
```

`plugin.json` and `README.md` are required (**CI**). `CHANGELOG.md` lists the [releases](RELEASES.md#release-a-plugin) of the plugin. Add only the other parts you use.

- Keep components in the standard folders. `plugin.json` and the marketplace entry can't set `skills`, `commands`, `agents`, `hooks`, `mcpServers`, `lspServers`, `outputStyles`, `workflows`, `themes`, `monitors` or `experimental` (**CI**). Otherwise the [catalog](https://vilostreiko.github.io/dev-digest-ai-marketplace/) could miss something the plugin runs.
- Only `plugin.json` goes inside `.claude-plugin/`. Components saved there don't load.
- Don't add a top-level `bin/` (**CI**). claude.ai and Cowork reject it. Use `scripts/`.
- Put instructions in a skill. A `CLAUDE.md` in the plugin root isn't loaded (**CI**).
- Every `SKILL.md` and agent file needs YAML frontmatter with `name` and `description` (**CI**). Say in the description when Claude should use it.
- Keep files out of Git LFS. Users would get pointer files instead of the content.

### Paths

Claude Code copies each plugin to a cache on its own, so files outside the plugin folder aren't there after an install.

- Don't use `../` paths. To share files between plugins, add a symlink that stays inside this repository.
- Use `${CLAUDE_PLUGIN_ROOT}` for the plugin's own files in hooks and MCP configs. The path changes with every version, so don't write to it.
- Use `${CLAUDE_PLUGIN_DATA}` for files that must survive an update.

## Manifest

```json
{
  "name": "my-plugin",
  "version": "0.1.0",
  "description": "What the plugin does",
  "author": { "name": "Your Name" },
  "license": "MIT"
}
```

| Field | Rule |
| :- | :- |
| `name` | Kebab-case, the same as the folder and the marketplace entry (**CI**). Permanent once published |
| `version` | `MAJOR.MINOR.PATCH`, set only here (**CI**). See [Releases](RELEASES.md) |
| `description`, `author`, `license` | Always set them |
| `displayName` | Optional label for users, shown in the catalog. Change this one, not `name` |
| `keywords` | 3 to 6 lowercase words that people search for, such as `react` or `code-review`. The catalog searches and filters by them, so reuse existing ones |
| `userConfig` | Use it for values the user must provide. See [Secrets](SECURITY.md#secrets) |

The [manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference) lists every field.

## Changelog

`CHANGELOG.md` in the plugin root is optional. The catalog shows its `## <version>` sections as release notes, in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format. A version without a section gets the titles of its commits instead.

## Dependencies

### Other plugins

List them in `dependencies` in `plugin.json`:

```json
{
  "dependencies": [{ "name": "shared-tools", "version": "^1.2.0" }]
}
```

- Set a version range. Without one, any new release of the dependency can break your plugin.
- Ranges resolve against `<plugin>--v<version>` git tags, so the dependency must be [tagged](RELEASES.md#release-a-plugin).
- Depend only on plugins from this marketplace. A plugin from another marketplace also needs `allowCrossMarketplaceDependenciesOn` in `marketplace.json`, which a maintainer has to approve.

### npm packages

Claude Code installs them when it installs the plugin, but only if all of this is true:

- `package.json` and `package-lock.json` are both in the plugin root and match.
- Every package comes from the registry, not from git or a local folder.
- `package.json` has no `overrides`.
- Nothing depends on install scripts, because they don't run.
- The install finishes within 60 seconds.

Don't commit `node_modules`.

### Anything else

For Python packages, or npm packages that must build native code, install them from a `SessionStart` hook into `${CLAUDE_PLUGIN_DATA}` with pinned versions. See the [official example](https://code.claude.com/docs/en/plugins/components#install-dependencies-into-the-data-directory).

List the programs the plugin expects on the machine, such as `jq` or `uv`, in its `README.md`. Scripts must fail with a clear message when one is missing.
