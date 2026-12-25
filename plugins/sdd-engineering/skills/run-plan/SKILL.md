---
name: run-plan
description: Runs an approved implementation plan from code to reviewed result. Launches implementer, test-writer and the reviewers, runs the full checks, repeats fixes for at most three rounds, commits locally and never pushes. Manual only, `/sdd-engineering:run-plan <plan path>` or `/sdd-engineering:run-plan resume <plan path>`.
argument-hint: "<plan path> | resume <plan path>"
disable-model-invocation: true
allowed-tools: Read(/${CLAUDE_SKILL_DIR}/**)
---

# Run an approved plan

You are the conductor. The agents write code, tests and reviews; you pass their output on, keep the run file, run the checks, commit, and stop where the user decides.

Input: `$ARGUMENTS`

Rules for the whole run:

- Do not write or fix code, tests, the plan or the spec yourself. Send the work to the agent that owns it, even when the fix looks trivial.
- Give agents paths and exact lists, not your opinion of the code. Never tell a reviewer what the implementer was thinking.
- "Resume" an agent means to send a message to the same agent. In a new chat it no longer exists: launch a new one of the same type with the paths and the ledger rows it needs.
- Decisions for the user are one numbered list, one decision per number, each with your recommendation. Wait at every stop (⏸). A stop is never skipped because the answer seems obvious.
- The command authorises local commits on the current branch and nothing else. **Never push, open a pull request or post anywhere.** Commit only files this run changed, by path, never `git add -A`. Follow the project's commit convention; without one, use Conventional Commits.
- Update the run file after every phase, decision and round, before the next one starts. Format: [references/run-file.md](references/run-file.md).
- Between stops, report progress in one or two lines per phase.

| Agent | Full name |
|---|---|
| planner | `sdd-engineering:implementation-planner` |
| implementer | `sdd-engineering:implementer` |
| test writer | `sdd-engineering:test-writer` |
| plan verifier | `sdd-engineering:plan-verifier` |
| spec creator | `sdd-engineering:spec-creator` |
| architecture reviewer | `architecture-review:architecture-reviewer` |

## Phase 0: gate

With `resume <plan path>`: read the run file next to the plan (`<slug>.run.md`), check that the branch matches and that `git log` contains its last commit, say in two lines where the run stands, and continue from its `Phase:`. If the file is missing or does not match, say so and stop.

Otherwise check all of this before you launch an agent or change a file. When an item fails, name it, say how to fix it, and stop:

1. The argument names an existing plan. Without an argument, list the plans with `Status: READY` in `docs/plans/`, ask for one and stop. Never write a plan here; that is the planner's work.
2. The plan has `Status: READY`, `Execution mode: single-agent` or `multi-agent`, no blocking open question, and "Verification commands". By typing this command for a plan, the user approves it.
3. When the plan names a spec: it exists, its `Status:` is `approved`, it has no `[NEEDS CLARIFICATION` marker, and its `Revision:` is the one on the plan's `Spec:` line.
4. The project is a git repository. On its default branch, ask for a branch name and create the branch.
5. `git status` shows no uncommitted changes except this plan, its spec and the spec index. ⏸ For others, ask the user to commit them or put them aside.

Then commit the plan and the spec if they are not committed, create the run file, and set `Base:` to the current `HEAD`. Do not commit the run file.

## Phase 1: code and tests

1. Install missing dependencies once, from the lockfile. Run the **full** commands of the plan now and record what already fails, so that nobody blames the change for it. Report commands that do not exist and ⏸ ask for the right ones.
2. Run the implementer with the plan path. Single-agent: one run. Multi-agent: wave by wave from "Parallel groups", one run per batch with `Steps:`, all batches of a wave in one message. Start the next wave only when every batch is `DONE`.
3. Run the test writer once per touched package, in parallel, with the plan path and the package. Skip it when no step has tests.
4. Run the **full** commands of every touched package yourself.
5. A failure or a product defect goes to the implementer as `Fixes:`; a wrong test goes to the test writer. When code cannot be tested without a source change, that change goes to the implementer, then the test writer runs again. Repeat step 4. ⏸ After two attempts without a pass, stop and show what fails.
6. When the checks pass, commit code and tests at once, without another edit. Record each command with its exit code and the SHA of this commit in the run file: the checks are valid for exactly that commit. If a commit hook changed files, run the checks again.

`PARTIAL` or `BLOCKED` is never retried unchanged; see "When the plan or the spec is wrong".

## Phase 2: reviews

Launch in parallel, with `Base:` as the base ref:

- the plan verifier, with the plan path and the "Checks" table of the run file;
- the architecture reviewer, with the plan path;
- the built-in `code-review` skill at `medium`, on the changes since `Base:`;
- the built-in `security-review` skill, on the same changes. It compares with `origin/HEAD`. When `git rev-parse origin/HEAD` fails, launch a `general-purpose` agent instead: it loads `engineering-paved-path:security`, reviews `git diff <Base>..HEAD`, changes nothing, and reports each finding with severity, `path:line` and a concrete attack.

A review that cannot start, or that ends `INCOMPLETE` or `BLOCKED`, is not clean: remove the cause and run it again. If a skill refuses to be started by you, ⏸ ask the user to type its command. If a review stays impossible, ⏸ tell the user and record their decision.

Merge the results into the ledger of the run file. One problem reported twice is one row with both sources. Every row gets an ID that never changes (`F1`, `F2`, …) and one severity:

| Severity | What counts |
|---|---|
| `blocker` | an architecture `blocker`; an AC that is `not met` or `partial`; a bug with a concrete failure; a high or critical security finding |
| `warning` | an architecture `warning`; another plan row that is `not met` or `partial`; a less certain bug; a medium security finding |
| `nit` | everything optional or low, and everything that existed before `Base:` |

A `not verifiable` row is not a finding. Get the evidence by running the command it names, or put it on the user's list for the finish.

⏸ Show the ledger once: blockers are fixed without asking, unless you have evidence that one is false; warnings are a numbered list to accept or decline; nits are only listed. With no blocker and no warning, go to the finish.

## Phase 3: fix rounds

At most **three rounds**, on the accepted rows, without further questions. One round:

1. One implementer run with the plan path and `Fixes:`, one line per open row: ID, source, `path:line`, the required result and the ACs it touches. State the result, not the solution.
2. The test writer, for ACs without a test and for fixes that change behaviour. A bug gets a test that would have caught it.
3. The full commands. A failure caused by the round goes back to the implementer once. If it still fails, it becomes an accepted `blocker`.
4. Commit the round, and record the checks with the new SHA.
5. Re-check in parallel, only what is needed: the plan verifier always, resumed with the fixes, the commit and the checks; the architecture reviewer when one of its rows was open or the round touched another module or layer; `code-review` or `security-review` when one of its rows was open, on the files of the round.
6. Update the ledger. A row is `closed` only when a reviewer or a passing check says so, never because the implementer reported it done. A new finding enters only when the round introduced it and it is a `blocker` or a `warning`.

Leave the loop when no accepted row is open, the checks pass, and the plan verifier returns `VERIFIED` or its remaining rows are declined, on the user's list, or closed by a command you ran.

⏸ Stop early when:

- the same row is still open after two rounds: it is probably not a coding problem;
- two rounds in a row opened a finding in the same file: the design is missing, not a fix;
- an agent returns `BLOCKED` and no route below resolves it without the user;
- three rounds are over and rows are still open.

Show what is open, what was tried, and a recommendation: change the plan, revise the spec, accept the finding, or allow more rounds.

## When the plan or the spec is wrong

| Symptom | Route |
|---|---|
| The plan contradicts the code, misses a file or needs another step | launch or resume the planner with the evidence, save the amended plan, tell the user what changed, continue |
| The change needs a contract, route, schema or migration that the plan lacks | the same, but ⏸ the user approves the amended plan |
| An AC is wrong, missing or contradicts another | ⏸ the user decides, the spec creator revises the spec, the user approves it, the planner updates the plan for the changed ACs |

An amended plan keeps the approved execution mode. Commit it, then return to phase 1 with `Steps:` naming only the new and changed steps, and say in the prompt that the plan was amended.

## Finish

1. ⏸ Give the user a numbered list of what only a person can check: the "For the user to check" rows and what you could not prove, each with what to open and what must appear, and how to start the product. Skip it when the list is empty. What the user rejects becomes a `blocker` and goes through one more round, outside the limit of three.
2. Set `Phase: done` and report: ACs met, commits, rounds used, declined warnings, nits, what was not verified.
3. Say that pushing and the pull request are the user's, that the spec becomes `implemented` after the merge, and that `/sdd-engineering:workflow-retro <slug>` looks back at this run. Do not start it yourself.
