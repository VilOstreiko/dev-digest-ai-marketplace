# dev-digest-ai-marketplace

A [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugins/create-marketplace) from Dev Digest AI. It has no plugins yet.

## Install

Add the marketplace once, then install plugins from it by name:

```
/plugin marketplace add VilOstreiko/dev-digest-ai-marketplace
/plugin install <plugin>@dev-digest-ai-marketplace
```

Auto-update is off by default. To turn it on, open `/plugin`, go to **Marketplaces** and select this marketplace.

On claude.ai and in Cowork you can add this repository as a marketplace yourself. Syncing it through **Organization settings** doesn't work, because that requires a private or internal repository.

Plugins can run code with your user permissions, so review a plugin before you install it.

## Add a plugin

1. Create the plugin folder. Only `plugin.json` goes inside `.claude-plugin/`:

   ```
   plugins/my-plugin/
     .claude-plugin/plugin.json
     README.md
     skills/<skill>/SKILL.md
     agents/<agent>.md
     hooks/hooks.json
     .mcp.json
     scripts/
   ```

   `plugin.json` and `README.md` are required. Add only the other parts you use.

2. Fill in `plugin.json`:

   ```json
   {
     "name": "my-plugin",
     "version": "0.1.0",
     "description": "What the plugin does",
     "author": { "name": "Your Name" },
     "license": "MIT"
   }
   ```

3. Add an entry to `plugins` in `.claude-plugin/marketplace.json`, using the same name as the folder and without `version`:

   ```json
   {
     "name": "my-plugin",
     "source": "./plugins/my-plugin",
     "description": "What the plugin does"
   }
   ```

4. Run the checks and try the plugin in a session:

   ```bash
   npm ci
   npm run validate
   claude --plugin-dir ./plugins/my-plugin
   ```

### Rules

- **Raise `version` in `plugin.json` with every change to a plugin.** Users keep their cached copy until it changes.
- **Treat a published plugin name as permanent.** To change the visible label, set `displayName`. If you do rename or remove a plugin, record it in `renames` in `marketplace.json`: `"old-name": "new-name"` or `"old-name": null`.
- **Keep each plugin self-contained.** It is copied to a cache on its own, so `../` paths don't work. To share files between plugins, use symlinks inside this repository.
- **Use `${CLAUDE_PLUGIN_ROOT}` for paths in hooks and MCP configs**, and `${CLAUDE_PLUGIN_DATA}` for files that must survive updates.
- **Don't add a top-level `bin/` to a plugin.** claude.ai and Cowork reject it.
- **Put instructions in a skill.** A `CLAUDE.md` in a plugin isn't loaded.

To also check version bumps and removed plugins locally, as pull requests do:

```bash
BASE_REF=origin/master npm run validate
```

## License

[MIT](LICENSE)
