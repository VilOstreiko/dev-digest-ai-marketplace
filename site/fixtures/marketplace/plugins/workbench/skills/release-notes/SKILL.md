---
name: release-notes
description: Drafts release notes from the merged pull requests.
hooks:
  PreToolUse:
    - matcher: Bash
      hooks:
        - type: command
          command: '"${CLAUDE_PLUGIN_ROOT}/scripts/setup.mjs" --check'
---

Group the changes by type and link every pull request.
