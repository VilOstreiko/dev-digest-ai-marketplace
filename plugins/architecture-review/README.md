# architecture-review

One agent, `architecture-reviewer`. It reads the diff of your branch and reports where the change breaks the architecture: a wrong dependency direction, business logic in the wrong layer, a module that reaches into another one, a contract changed on one side only.

It is for teams that want this check before a pull request, done by a reviewer that has not seen the author's reasoning. It never edits code.

## Install

```
/plugin marketplace add https://github.com/VilOstreiko/dev-digest-ai-marketplace.git
/plugin install architecture-review@dev-digest-ai-marketplace
```

This also installs `engineering-paved-path`, which holds the architecture skills. Then run `/reload-plugins` or restart Claude Code.

## Quick start

On your feature branch, ask:

> Use the architecture-reviewer agent on this branch. Base: origin/main.

Its full name is `architecture-review:architecture-reviewer`. After you fix the findings, stay in the same chat:

> Ask the same architecture-reviewer to re-check findings 1 and 3. The fix is in the last commit.

## How it reviews

1. It finds the changed files, committed or not.
2. It learns your rules from `CLAUDE.md` or `AGENTS.md`, the documents they name, and your import-lint configuration.
3. It loads the matching skill: `onion-architecture` for a layered TypeScript backend, `frontend-ui-architecture` for React and Next.js. **Your rules win** when they differ.
4. It runs your own architecture checks, if there are any, and reads the diff.

| It checks | It leaves to others |
| :- | :- |
| dependency direction and cycles | style and naming taste |
| responsibilities of each layer | test quality |
| module and feature boundaries | security |
| both sides of a contract | whether the change matches a plan |
| registration and placement of new code | fixing the code |

## The result

| Verdict | Meaning |
| :- | :- |
| `CLEAN` | No findings. This is a normal result. |
| `FINDINGS` | A numbered list, most severe first |
| `INCOMPLETE` | One of your checks could not run, or a skill could not be loaded, and reading found nothing |

Each finding names a place, a rule and the offending code:

```
1. [introduced] [blocker] src/modules/orders/service.ts:12: the use case imports the ORM
   Rule: onion-architecture, hard rule 1
   Code: `import { eq } from 'drizzle-orm';`
   Fix direction: move the query into the repository and expose it on the port.
```

| Severity | Meaning |
| :- | :- |
| `blocker` | breaks a written rule or a contract |
| `warning` | will make the next change harder |
| `nit` | optional |

Old violations that your change does not touch are not reported, unless you ask for a full audit.

## Teach it your architecture

The more your repository says, the more precise the review. In `CLAUDE.md`, a few lines are enough:

```md
## Architecture
- `src/domain` imports nothing from `src/infra` or `src/http`.
- Modules talk to each other only through `src/modules/<name>/index.ts`.
- Run `npm run lint:imports` to check this.
```

## Dependencies

| Plugin | Version | Why |
| :- | :- | :- |
| `engineering-paved-path` | `^1.0.0` | the skills `onion-architecture` and `frontend-ui-architecture` |

`sdd-engineering` runs this agent in its review phase.

## Permissions and data

| What | Details |
| :- | :- |
| Tools | `Read`, `Grep`, `Glob`, `Bash`, `Skill`. No tool that edits files. |
| Runs on your machine | A `PreToolUse` hook, `scripts/readonly-guard.mjs`. Hooks run with your user rights. This one reads the pending Bash command and allows or blocks it; it starts no program, writes nothing and has no network access. It ignores your main session and every other agent. |
| Allowed commands | Read-only ones such as `git diff` and `rg`, and check commands of your project: scripts named like `lint`, `arch`, `typecheck` or `test`, and tools such as `eslint`, `depcruise` and `tsc --noEmit`. Installs, fixes, baseline updates, redirects to files and secret files are blocked. |
| Sent outside | Nothing by the plugin itself. |
| Files outside the project | None are written. |

A check script of your project runs whatever your project put in it. The guard looks at the command, not inside the script.

## Requirements

git, and Node.js 22 or later for the hook. Without Node.js Claude Code shows a warning and the guard is off; the agent still has no editing tools.

## Limits

- The bundled layering rules are written for TypeScript. In other languages the agent relies on your own rules and on general checks.
- It judges one change, not the whole system.

[MIT](https://github.com/VilOstreiko/dev-digest-ai-marketplace/blob/master/LICENSE). Releases are in the [changelog](CHANGELOG.md), sources in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
