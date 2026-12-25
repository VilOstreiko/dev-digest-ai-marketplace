# research-tools

One agent, `researcher`. Give it a concrete question; it searches your repository, the web or both, and returns a short report in which every claim has a `path:line` or a link.

Use it when an answer needs reading many files or several documentation pages, and you want the conclusion in your chat without the search itself. It changes nothing.

## Install

```
/plugin marketplace add https://github.com/VilOstreiko/dev-digest-ai-marketplace.git
/plugin install research-tools@dev-digest-ai-marketplace
```

Then run `/reload-plugins` or restart Claude Code.

## Quick start

Ask in the chat:

> Use the researcher agent: where is the order total computed, and where is it stored?

Its full name is `research-tools:researcher`. For several independent questions, ask for one researcher per question; they run in parallel.

## What it does

| Mode | The answer comes from | Evidence |
| :- | :- | :- |
| repo | code, configuration, docs and git history | `path:line` or a commit SHA |
| external | official docs, release notes, standards, issues | link with version and date |
| both | the repository first, then external sources for the version you use | both |

The report has the same parts each time: the question, a short answer with its confidence, numbered findings, sources, and what was **not found**. The last part tells you which places were searched without a result.

## Good questions

The agent cannot ask you anything while it works. If the task is unclear, it returns up to five questions with suggested defaults instead of guessing; answer them and it continues.

| Instead of | Ask |
| :- | :- |
| "Look into caching" | "Which API responses do we cache, where, and for how long?" |
| "Check Fastify" | "Does Fastify v5 still support `reply.sent`, and what replaces it?" |
| "Are our migrations fine?" | "Does our migration setup follow the current Drizzle Kit docs for the version we use?" |

Name the package or service when the repository has several.

## Dependencies

None. `sdd-engineering` uses this agent to collect evidence for specs and plans.

## Permissions and data

| What | Details |
| :- | :- |
| Tools | `Read`, `Grep`, `Glob`, `Bash`, `WebSearch`, `WebFetch`. No tool that edits files. |
| Runs on your machine | A `PreToolUse` hook, `scripts/readonly-guard.mjs`. Hooks run with your user rights. This one reads the pending Bash command and allows or blocks it; it starts no program, writes nothing and has no network access. It ignores your main session and every other agent. |
| Allowed commands | Read-only ones such as `git log`, `git show`, `rg`, `ls` and `cat`. Redirects to files, command substitution and files that look like secrets (`.env`, private keys) are blocked. |
| Sent outside | Search queries and page addresses, in external mode. The agent is told to keep them generic, without your code, internal names or secrets. That is an instruction, not a technical barrier: ask for repo mode when nothing may leave your machine. |
| Files outside the project | None are written. |

## Requirements

Node.js 22 or later for the hook. Without it Claude Code shows a warning and the guard is off; the agent still has no editing tools. Questions about history need git.

## Limits

- One question per run.
- The `Read` tool is not covered by the hook. To block secret files for every tool, add `Read` deny rules to your Claude Code permissions.
- Private pages behind a login cannot be opened.

[MIT](https://github.com/VilOstreiko/dev-digest-ai-marketplace/blob/master/LICENSE). Releases are in the [changelog](CHANGELOG.md), sources in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
