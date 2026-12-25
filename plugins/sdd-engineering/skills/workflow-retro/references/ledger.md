# Ledger format

`docs/retro/ledger.md` has three sections, always in this order: Proposals, Agents, Runs. IDs are never reused: runs are `R1`, `R2`, …, proposals `P1`, `P2`, ….

## Proposals

One row per proposal. Only `Status` and `Effect` change later.

| Field | Values |
|---|---|
| Where | `project`, `plugin` |
| Status | `open`, `applied`, `reported` (given to the user as an issue text), `declined` |
| Effect | `-` until applied, then `not seen yet`, `confirmed (R<n>)`, `no effect (R<n>)`, `worse (R<n>)` |

```md
| ID | Run | Where | File | Change | Evidence | Status | Effect |
|---|---|---|---|---|---|---|---|
| P1 | R1 | project | `CLAUDE.md` | Name the command that runs a single test file | implementer searched for it in 3 runs | applied | confirmed (R3) |
```

## Agents

A `###` heading per agent type, plus `### Conductor` for the main session and `### Workflow` for order, stops and hand-offs. One bullet per observation:

```md
- [R1, R3] hard: the check command in the plan did not accept file paths, so every step ran the whole suite.
```

- Tags: `hard`, `easy`, `duplicated`, `missed`, `input`, `works`. Add `guess` after the tag when the evidence is indirect.
- The same cause seen again adds the run ID to the existing bullet. The number of runs in the brackets shows how often it happens.
- When a change removed the cause, append `→ fixed by P<n>` and keep the bullet.
- Name a file, command or number, so that the bullet is useful without the transcript.

## Runs

Newest last, never edited later. Leave out a line that has nothing to say.

```md
### R1, 2026-01-31, run-plan <slug>, deep

- Outcome: <what was delivered, final status, commits>
- Agents: <agents>, <runs>, peak <n> in parallel, <minutes>
- Tokens: total <n> (cache read <n>, cache write <n>, output <n>); main session <n>, agents <n>
- Order: implementer ∥ implementer → test-writer → plan-verifier ∥ architecture-reviewer → …
- Review: plan-verifier <n> accepted / <n> declined; found by one reviewer only: <n>
- Fix rounds: <n> (<cause>)
- User stops: <n>, avoidable <n>
- Proposals: P1, P2
- Not visible: <parts of the run without data>
```

When the script gave no numbers, the token line is `Tokens: not available`.
