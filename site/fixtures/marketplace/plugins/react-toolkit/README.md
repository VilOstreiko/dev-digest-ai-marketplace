# React Toolkit

Tools for working with **React** code in Claude Code. The plugin targets large codebases, where refactoring by hand is slow.

## What is inside

| Component | What it does |
| :- | :- |
| `refactor-component` | Splits a component in safe steps |
| `audit-component` | Reports performance and accessibility problems |

See the [refactoring guide](docs/guide.md) and the diagram:

![Refactoring steps](docs/steps.png)

## Usage

```bash
claude --plugin-dir ./plugins/react-toolkit
```

- [x] Works with function components
- [ ] Works with class components without hooks
