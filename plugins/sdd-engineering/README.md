# sdd-engineering

Spec-driven development with a team of agents. You describe a feature; the agents turn it into a spec, a plan, code with tests, and independent reviews. You decide what is built and approve each stage.

It is for developers who want larger features from Claude Code without losing track of what was asked, why, and whether it was really done. For a small fix you do not need it.

## Install

```
/plugin marketplace add https://github.com/VilOstreiko/dev-digest-ai-marketplace.git
/plugin install sdd-engineering@dev-digest-ai-marketplace
```

This also installs the [three plugins it depends on](#dependencies). Then run `/reload-plugins` or restart Claude Code.

Auto-update is off by default. To get new versions automatically, open `/plugin`, go to **Marketplaces**, select `dev-digest-ai-marketplace` and turn on auto-update.

## How it works together

```mermaid
flowchart TD
  I([Your idea, ticket or design]) --> SC[spec-creator]
  SC <-->|questions about code or docs| R[researcher]
  SC -->|numbered decisions| U1{{You decide}}
  U1 --> S[(Spec, approved)]
  S --> P[implementation-planner]
  P <-->|questions| R
  P --> U2{{You approve the plan}}
  U2 --> RUN[/run-plan/]
  subgraph run["/sdd-engineering:run-plan"]
    RUN --> IM[implementer, in waves]
    IM --> TW[test-writer] --> CH[full checks]
    CH --> PV[plan-verifier]
    CH --> AR[architecture-reviewer]
    CH --> CR[code-review and security-review]
    PV & AR & CR --> L[One list of findings]
    L -->|up to 3 rounds| IM
  end
  L -->|nothing open| U3{{You check the result and push}}
  U3 --> WR["/sdd-engineering:workflow-retro"]
```

Three ideas hold it together:

- **Every requirement has a number.** The spec defines `AC-1`, `AC-2`, …; each plan step names the ACs it covers, tests are written from them, and `plan-verifier` proves each one.
- **Nobody checks their own work.** Tests and reviews are done by agents that did not write the code and have not seen the author's reasoning.
- **Nothing is guessed.** An open question becomes a decision for you or a `[NEEDS CLARIFICATION]` marker, and the next stage refuses to start while one is left.

## Quick start

**1. Write the spec.** Paste the requirements and, if you have them, paths to screenshots:

> Use the spec-creator agent for this feature: customers can cancel a running export from the export page. Run its research requests, and show me its decisions.

Answer by number ("1 yes, 2 default, 3: 404"). The agent writes `specs/<date>-<name>.md`. Read it, then:

> The spec is approved.

**2. Make the plan.**

> Use the implementation-planner agent for specs/2026-03-02-cancel-export.md and save the plan to docs/plans/cancel-export.md. Then show me the steps and its open questions.

**3. Run it.** Read the plan first: typing this command approves it.

```
/sdd-engineering:run-plan docs/plans/cancel-export.md
```

A new chat is a good idea here, because everything the run needs is in the two files. If it is interrupted, continue in any chat:

```
/sdd-engineering:run-plan resume docs/plans/cancel-export.md
```

**4. Look back.** In the chat of the run:

```
/sdd-engineering:workflow-retro
```

## Agents

| Agent | When | Give it | You get |
| :- | :- | :- | :- |
| `spec-creator` | before anything is planned | requirements, ticket text, screenshots, code pointers | an analysis with numbered decisions, then a spec |
| `implementation-planner` | the spec is approved, or a task changes no behaviour | the spec path or the task | a plan with steps, files, skills, tests and check commands |
| `implementer` | the plan is approved | the plan path, optionally `Steps:` or `Fixes:` | code and a report with exit codes |
| `test-writer` | code exists and needs tests | the plan path, or files and behaviours | tests and a report |
| `plan-verifier` | code, tests and checks are done | the plan path, a base ref, check results | a table that proves or disproves every requirement |

From other plugins: `research-tools:researcher` answers questions with evidence, and `architecture-review:architecture-reviewer` reviews the layers.

Each agent also works alone. For example:

> Use the test-writer agent: cover the discount rules in src/pricing/discount.ts. Expected values are in specs/2026-03-02-discounts.md.

## Skills

| Skill | Who starts it | What it does |
| :- | :- | :- |
| `run-plan` | only you | Conducts phases from code to reviewed result, commits locally, stops for your decisions |
| `workflow-retro` | only you | Shows what each agent did and cost, and proposes improvements. Add `deep` for errors and timelines |
| `spec-writing` | Claude or you | EARS criteria, spec format, a worked example |
| `spec-analysis` | Claude or you | Six categories of questions that find gaps in a request |

## What you decide

`run-plan` stops and waits when:

- a warning from a review can be accepted or declined;
- the plan needs a new contract, or the spec turns out to be wrong;
- checks keep failing, or a finding survives two rounds;
- something can be checked only by a person looking at the product.

It fixes blockers without asking. It never pushes, opens a pull request or posts anywhere.

## Files it creates

| File | What | Commit it? |
| :- | :- | :- |
| `specs/<date>-<name>.md` | the spec: what and why | yes |
| `docs/plans/<name>.md` | the plan: how, in which order | yes |
| `docs/plans/<name>.run.md` | state of the run: phase, checks, findings | no. Add `docs/plans/*.run.md` to `.gitignore` |
| `docs/retro/ledger.md` | history of retrospectives | yes |

If your project keeps specs or plans elsewhere, name the path in the prompt. The folders must be called `specs` and `plans`, because the hooks protect files by these names.

### Statuses

| Status | Meaning |
| :- | :- |
| Spec `draft` → `approved` → `implemented` | only you approve, and only when every mandatory requirement has an acceptance criterion; `superseded by` marks a replaced spec |
| Plan `READY` | complete, waiting for your approval |
| Plan `NEEDS_DECISION`, `NEEDS_CLARIFICATION`, `NEEDS_RESEARCH` | the planner needs an answer |
| Plan `BLOCKED` | the spec is missing, not approved or contradictory |
| Report `DONE`, `PARTIAL`, `BLOCKED` | result of `implementer` or `test-writer` |
| Verification `VERIFIED`, `GAPS` | every requirement is proven, or some are not |

## Prepare your project

Two things in `CLAUDE.md` make the biggest difference: the commands that check a package, and the architecture rules.

```md
## Checks
- One file: `npm test -- <files>`. Everything: `npm run typecheck && npm test && npm run lint`.

## Architecture
- `src/domain` imports nothing from `src/infra`.
```

The planner copies the commands into the plan, and every later stage uses them. Check results count only for the commit they were made on.

## Dependencies

| Plugin | Version | Used for |
| :- | :- | :- |
| `engineering-paved-path` | `^1.0.0` | technology skills that the planner names per step and the other agents load; `mermaid-diagram` |
| `research-tools` | `^1.0.0` | `researcher`, evidence for specs and plans |
| `architecture-review` | `^1.0.0` | `architecture-reviewer` in the review phase |

`run-plan` also starts the `code-review` and `security-review` skills that are built into Claude Code. In a repository without `origin/HEAD`, where `security-review` cannot run, a general agent reviews the change with `engineering-paved-path:security`.

## Permissions and data

| Agent | Can change | Shell |
| :- | :- | :- |
| `spec-creator` | Markdown in `specs/` folders | read-only commands |
| `implementation-planner` | nothing | none |
| `implementer` | project files, except specs and plans | yes, without `git push`, `commit`, `reset`, `checkout`, `stash` and similar, and without `gh` |
| `test-writer` | test files | the same, and no new dependencies or snapshot updates |
| `plan-verifier` | nothing | read-only commands and your test, type and lint commands |

- **Runs on your machine.** A `PreToolUse` hook, `scripts/write-guard.mjs`, enforces the table. Hooks run with your user rights, outside the sandbox. This one reads the pending call and allows or blocks it; it starts no program, writes nothing and has no network access. It ignores your main session and agents of other plugins.
- **Reads outside the project.** `run-plan`, `spec-writing` and `workflow-retro` can read the files in their own plugin folder without asking you. `workflow-retro` also runs `collect.mjs`, which reads the session transcripts that Claude Code keeps in `~/.claude/projects`. It prints numbers and shortened excerpts, and hides common secret formats.
- **Sent outside.** `spec-creator` can use web search and open pages. It is told to keep queries generic, without your code, internal names or secrets. That is an instruction, not a technical barrier. The other agents and all scripts send nothing.
- **Git.** `run-plan` commits on your current branch.

The hook is a safety net against mistakes, not a sandbox: code that an agent runs, such as your tests, can do anything your user can.

## Requirements

- git and Node.js 22 or later. Without Node.js Claude Code shows a warning, the guard is off and the retro has no numbers.
- `opus` and `sonnet` available in your Claude Code. A run starts many agents and uses far more tokens than a normal chat; `workflow-retro` shows how many.

## Limits

- Designs and tickets are not opened from links. Paste the text or give file paths; the main session can fetch them for you if it has the tools.
- The bundled technology skills are for TypeScript. In other languages the agents follow your project's rules.
- Agents do not open a browser. What only a person can see ends up on your list.
- The agents write no documentation and keep no change log for your project.
- Updating the plugin or going back to an older version does not touch your project. Specs, plans, code and commits that the agents made stay as they are; undo them with git.

## Evals

The plugin has eight cases in `evals/`. Seven check that a stage refuses to guess or to skip a requirement, and one that the planner turns an approved spec into a complete plan. Run them from the root of a clone of this repository. The target is the `plugins` folder, so that the dependencies load too:

```bash
claude plugin eval plugins --eval-dir sdd-engineering/evals --scaffold --runs 1 --ablation none --max-cost-usd 10 --allow-tools Write Edit Bash
```

This uses your account and costs tokens. The first run asks whether you trust the folder.

[MIT](https://github.com/VilOstreiko/dev-digest-ai-marketplace/blob/master/LICENSE). Releases are in the [changelog](CHANGELOG.md), sources in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
