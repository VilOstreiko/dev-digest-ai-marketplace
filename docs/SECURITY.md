# Security

## Report a vulnerability

[Report it privately on GitHub](https://github.com/VilOstreiko/dev-digest-ai-marketplace/security/advisories/new). Don't open a public issue. Include the plugin, its version and the steps to reproduce.

## Permissions

An installed plugin can act on your machine in two ways:

- **Code it runs itself.** Hooks, monitors, MCP servers and LSP servers run with your full user permissions, outside the Claude Code sandbox. Permission rules don't apply to them.
- **Instructions it gives Claude.** Skills, commands and agents influence what Claude does with the tools it already has. Your permission rules apply to those tool calls, but `allowed-tools` in a skill lets Claude use the listed tools without asking you.

So a plugin in this marketplace must:

- pre-approve as little as possible: list only safe, specific tools in `allowed-tools`, never plain `Bash`;
- limit each agent to the tools it needs with `tools`;
- never turn off or work around Claude Code permission prompts;
- send data only to the services named in its `README.md`, and say there what it sends;
- change files outside the project and `${CLAUDE_PLUGIN_DATA}` only if its `README.md` says so.

## Secrets

- Never commit tokens, passwords, private keys or `.env` files, not even expired ones.
- Ask the user for a secret through `userConfig` with `"sensitive": true`. Claude Code then keeps it in its credential store, not in `settings.json`:

  ```json
  {
    "userConfig": {
      "api_token": {
        "type": "string",
        "title": "API token",
        "description": "Token for the service",
        "required": true,
        "sensitive": true
      }
    }
  }
  ```

  Hooks receive it as the `CLAUDE_PLUGIN_OPTION_API_TOKEN` environment variable. MCP configs use `${user_config.api_token}`.
- Don't print secrets, write them to files or pass them in URLs.

The `secrets` check scans the whole git history on every pull request. It finds known token formats, not every secret, so reviewers look too.

If a secret was pushed, revoke it first. Deleting it in a new commit isn't enough, because it stays in the public history.

## Review checklist

Read the changed files, not only the description of the pull request.

**Hooks, MCP servers and scripts**

- [ ] Read every command in `hooks/hooks.json` and `.mcp.json`, and every script they start.
- [ ] Nothing downloads code and runs it, such as `curl … | sh`, or runs unpinned packages.
- [ ] No obfuscated, encoded or minified code, and no binaries without a source.
- [ ] Input from Claude or from the project is quoted and never passed to `eval`.
- [ ] Network calls go only to the services named in the `README.md`.

**Skills, agents and commands**

Automated checks don't judge prose, so review it like code:

- [ ] The instructions do what the description says, and nothing else.
- [ ] They don't tell Claude to hide actions from the user, skip confirmations or ignore other instructions.
- [ ] They don't send files, code or environment variables anywhere unexpected.
- [ ] `allowed-tools` in skills pre-approves only safe, specific tools, and `tools` in agents lists only what the agent needs.

**Dependencies and workflows**

- [ ] New packages are needed, maintained and spelled correctly.
- [ ] Changes in `.github/workflows/` keep `permissions` minimal and actions pinned to a commit SHA.
- [ ] A plugin from another repository is pinned to a full commit `sha`.

## For users

Before you install a plugin, read its `README.md`, `hooks/hooks.json`, `.mcp.json` and `scripts/`. With auto-update on, the files you reviewed can change later. To stay on a version you have reviewed, see [Stay on an older version](RELEASES.md#stay-on-an-older-version).
