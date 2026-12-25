# React Toolkit

Tools for working with **React** code in Claude Code. The plugin targets large codebases, where refactoring by hand is slow.

## What is inside

| Component | What it does |
| :- | :- |
| `refactor-component` | Splits a component in safe steps |
| `audit-component` | Reports performance and accessibility problems |

See the [refactoring guide](docs/guide.md) and the diagram:

![Refactoring steps](docs/steps.png)

## How it works

```mermaid
flowchart LR
  A[Audit] -->|problems| B{Large component?}
  B -->|yes| C[Split it]
  B -->|no| D[Fix in place]
```

## Usage

```bash
claude --plugin-dir ./plugins/react-toolkit
```

- [x] Works with function components
- [ ] Works with class components without hooks
