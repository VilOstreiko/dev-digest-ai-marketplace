---
name: refactor-component
description: Refactors a React component step by step and previews every change. Use when a component is too large or mixes concerns.
allowed-tools: Read Grep Bash(npm run lint *)
---

# Refactor a component

1. Read the component and list its responsibilities.
2. Propose a plan: extract child components, lift state up, replace effects with derived values.
3. Apply one step at a time and show the diff after each one.

Follow the rules in [patterns](references/patterns.md). Pass the path as `/react-toolkit:refactor-component <path>`.
