---
name: audit-component
description: Audits a React component for performance antipatterns and missing accessibility attributes.
allowed-tools: Read, Grep
---

Files changed on this branch: !`git diff --name-only origin/main`

Environment:

```!
node --version
npm ls react
```

Check memoization, effect dependencies and keyboard support. Report the findings by priority.
