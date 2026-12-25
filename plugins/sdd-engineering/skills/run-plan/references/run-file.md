# Run file

`<slug>.run.md`, next to the plan (by default `docs/plans/<slug>.run.md`), is the only memory of a run between chats. It must be enough for a session that has seen nothing else to continue. It holds pointers, not copies: never paste a report, a plan or a spec into it, and no secrets. It is not committed.

```md
# Run: <feature>
Slug: <slug>
Phase: <0 to 3 | finish | done>, <what is next, one line>
Waiting for user: <the question> | no
Branch: <branch>
Base: <sha of HEAD before the first code change>
Last commit: <sha>
Spec: <path>, revision <n> | none, task mode
Plan: <path>
Execution mode: single-agent | multi-agent
Review round: <0 to 3>

## Decisions
- <phase>: <question> → <answer>

## Steps
| Batch | Steps | Agent status | Note |
|---|---|---|---|

## Checks
| Commit | Package | Command | Exit | Summary |
|---|---|---|---|---|

## Failing before the change
- <command>: <what fails> or "none"

## Ledger
| ID | Severity | Source | path:line | Problem and what must change | Status | Rounds |
|---|---|---|---|---|---|---|

## For the user to check
1. <AC-ID>: <what to open and what must appear>; open | ok | rejected
```

- Ledger `Status`: `open`, `accepted`, `declined`, `closed`, `info` (nits). A closed row keeps its line, with the commit that closed it.
- `Source` names the reviewer and its own number, for example `architecture-reviewer 2` or `plan-verifier SPEC-…/AC-4`.
- `Checks` keeps one block per commit, the newest last. A check counts only for its own commit.
- After an interruption, compare `Steps` and `Rounds` with `git log <Base>..HEAD` and `git status` before you continue. The code wins over the file.
