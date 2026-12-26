# Releases

Each plugin has its own version and release history. The version lives only in the plugin's `plugin.json`.

## Choose the version

Every change to a plugin raises its version, because Claude Code updates a user's copy only when the version changes. CI fails a pull request that forgets this. Versions follow [SemVer](https://semver.org) as `MAJOR.MINOR.PATCH`, without pre-release suffixes:

| Raise | When | Example |
| :- | :- | :- |
| MAJOR | Users have to change something | A skill is renamed or removed, an option becomes required, a hook starts blocking actions |
| MINOR | Something new, and existing use still works | A new skill, agent or optional setting |
| PATCH | A fix with no new behavior | A bug fix, clearer instructions, documentation |

While a plugin is at `0.x`, a MINOR release may break things. Move to `1.0.0` when others can rely on it.

## Release a plugin

Raise `version` in `plugin.json`, add the version, its date and the changes to the top of the plugin's `CHANGELOG.md`, and merge the pull request. Users can get the new version from this moment.

After the merge, the `Release tags` workflow tags every plugin version that has no tag yet, such as `my-plugin--v1.2.0`. Tags make rollback easy, and [version ranges in dependencies](PLUGIN-GUIDELINES.md#other-plugins) need them. Never move or reuse a tag.

If the workflow failed, run it again from the **Actions** tab. To see which tags are missing, run `node scripts/tag-releases.mjs` on an up-to-date `master`.

## Roll back a release

Release the old content under a new, higher version. CI rejects a lower version, and a higher one reaches users like any other update.

For example, to undo `1.3.0` and return to `1.2.0`:

1. Restore the plugin folder from the last good tag:

   ```bash
   git restore --source my-plugin--v1.2.0 --staged --worktree plugins/my-plugin
   ```

2. Set `version` to `1.3.1` in `plugin.json`.
3. Open a pull request titled `fix(my-plugin): roll back to 1.2.0` and merge it.

If the release was harmful, also tell users to update right away, because auto-update is off by default.

## Rename or remove a plugin

A plugin name is permanent for users, because their settings refer to it. To change only the label, set `displayName`.

If you must rename or remove a plugin, record it in `renames` at the top level of `marketplace.json`, or CI fails:

```json
{
  "renames": {
    "old-name": "new-name",
    "removed-plugin": null
  }
}
```

Keep old entries forever. If you rename a plugin again, add a second entry.

## For users

### Update

```bash
claude plugin update my-plugin@dev-digest-ai-marketplace
```

Then run `/reload-plugins` or restart Claude Code. To update automatically, open `/plugin`, go to **Marketplaces**, select this marketplace and turn on auto-update.

### Stay on an older version

Add the marketplace at a release tag instead of the latest state:

```bash
claude plugin marketplace remove dev-digest-ai-marketplace
claude plugin marketplace add "https://github.com/VilOstreiko/dev-digest-ai-marketplace.git#my-plugin--v1.2.0"
claude plugin install my-plugin@dev-digest-ai-marketplace
```

Removing the marketplace also uninstalls its plugins and deletes their saved options and data, so install again the ones you need. The tag holds the whole marketplace at that point, so every plugin stays at its version from then. To get updates again, repeat the steps without `#my-plugin--v1.2.0`.
