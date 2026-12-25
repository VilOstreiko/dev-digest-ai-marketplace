# Spec: spec-driven development plugins

Spec ID: SPEC-2026-12-25-sdd-plugins
Status: approved

## Problem and goal

A working set of agents and skills for spec-driven development (SDD) exists, but only inside one product repository, tied to its folders, scripts and rules. This marketplace publishes that set as four plugins that work in any repository. Parts that more than one plugin needs are separate, reusable plugins.

## Plugins

| Plugin | Contents | Depends on (`^1.0.0`) |
| :- | :- | :- |
| `engineering-paved-path` | 12 skills: `react-best-practices`, `next-best-practices`, `frontend-ui-architecture`, `react-testing-library`, `fastify-best-practices`, `onion-architecture`, `drizzle-orm-patterns`, `postgresql-table-design`, `zod`, `typescript-expert`, `security`, `mermaid-diagram` | – |
| `research-tools` | Agent `researcher` | – |
| `architecture-review` | Agent `architecture-reviewer` | `engineering-paved-path` |
| `sdd-engineering` | Agents `spec-creator`, `implementation-planner`, `implementer`, `test-writer`, `plan-verifier`; skills `run-plan`, `workflow-retro`, `spec-writing`, `spec-analysis`; evals | all three |

```mermaid
flowchart TD
  SDD[sdd-engineering] --> RT[research-tools]
  SDD --> AR[architecture-review]
  SDD --> EPP[engineering-paved-path]
  AR --> EPP
```

- A skill that more than one plugin uses lives in `engineering-paved-path`. `spec-writing` and `spec-analysis` serve only `spec-creator`, so they stay in `sdd-engineering`.
- `architecture-review` takes its rules from `onion-architecture` and `frontend-ui-architecture`, so it depends on `engineering-paved-path` even when it is installed alone.

## Workflow

```mermaid
flowchart LR
  S[Sources] --> SC[spec-creator]
  SC <--> R[researcher]
  SC --> SP[Approved spec]
  SP --> IP[implementation-planner]
  IP <--> R
  IP --> P[Approved plan]
  P --> RP
  subgraph RP[run-plan]
    I[implementer] --> T[test-writer] --> V[Reviews] --> F[Fix rounds, at most 3]
  end
  RP --> W[workflow-retro]
```

`run-plan` starts from an approved plan. The user leads the spec and planning stages in the conversation.

## Design decisions

1. **Explicit inputs.** Agents get the spec, the plan, the base ref and the check commands from the prompt or the plan. Default locations are `specs/`, `docs/plans/<slug>.md`, `docs/plans/<slug>.run.md` and `docs/retro/ledger.md`.
2. **Check evidence.** The plan lists the check commands. `run-plan` records each command, its exit code and the commit in the run file. `plan-verifier` accepts the evidence only when that commit is `HEAD` and no code has changed since.
3. **Skills by full name.** Agents call skills with the Skill tool, for example `engineering-paved-path:zod`. The planner maps technology to skill, and each step names its skills, so an agent loads only what the step needs.
4. **Guards.** Claude Code ignores `hooks` in a plugin's agent files. Each plugin with restricted agents ships `hooks/hooks.json`. The guard script acts only when `agent_type` is one of the plugin's own agents.
5. **No connectors.** `spec-creator` lists no MCP tools, because their names differ between users. The main session passes design and ticket content as text or files.
6. **Rewritten Next.js skill.** The original has no license and its publisher withdrew it, so `next-best-practices` is written from the official documentation.
7. **Reference files.** Claude Code asks before it reads a file outside the project, and a background agent cannot answer. Skills with reference files list `Read(/${CLAUDE_SKILL_DIR}/**)` in `allowed-tools`, so they can read their own folder and nothing else.

## Acceptance criteria

- AC-1: `npm run validate` passes for the four plugins.
- AC-2: Installing `sdd-engineering` from this marketplace also installs and enables its three dependencies.
- AC-3: Every `plugin:component` reference in a plugin names an existing component, and its plugin is the same one or is listed in `dependencies`.
- AC-4: No agent, skill, script, eval or README refers to a product, path, script or convention of a single repository. The exceptions are `THIRD_PARTY_NOTICES.md` and this marketplace's name in install commands and links.
- AC-5: A guard blocks a write by a read-only agent and never affects the main session or another plugin's agents.
- AC-6: `implementer` refuses a plan that is not `READY`, and `implementation-planner` refuses a spec that is not `approved`.
- AC-7: `run-plan` never pushes and stops when there is no approved plan.
- AC-8: Every plugin has a `CHANGELOG.md` and a `README.md` that covers installation, a quick start, capabilities, examples, dependencies, permissions and data, requirements and limits.
- AC-9: Every third-party skill is listed with its source and license.

## Out of scope

Product specs, plans, insight files, secrets, caches, the product's own MCP server, and the source repository's documentation writer and pre-PR gate.
