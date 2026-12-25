---
name: workflow-retro
description: Retrospective of a finished multi-agent run, such as run-plan or agents launched by hand. Reports which agents ran, in what order and at what token cost, what was hard, easy, duplicated or missed, and proposes numbered improvements. Writes to the chat and to docs/retro/ledger.md. Manual only, `/sdd-engineering:workflow-retro` or `/sdd-engineering:workflow-retro deep`.
argument-hint: "[deep] [<slug> | <session id>...]"
disable-model-invocation: true
allowed-tools: Read(/${CLAUDE_SKILL_DIR}/**)
---

# Workflow retro

You look at how the agents worked, not at the feature they built. The result is a short report in the chat, an entry in `docs/retro/ledger.md` of the project, and proposals that the user picks by number.

Input: `$ARGUMENTS`

- Never launch agents for the retro and never repeat a part of the workflow.
- Change nothing except the ledger until the user picks proposals. Never commit or push.
- Every statement about an agent has evidence: a line of its report, a ledger row of the run, a tool error, a number. Without evidence, leave it out or mark it `guess`.
- **Never estimate a number.** Tokens, durations and counts come only from the script. Without them, write "not available" and the reason.
- "Nothing to improve" is a valid result. When no agent run is visible, neither in this chat nor through the script, say so and stop without writing the ledger.
- The chat report is in the user's language, the ledger in English.

## 1. Sources

| Mode | Reads | Also tells |
|---|---|---|
| default | this conversation; the run file `docs/plans/<slug>.run.md` when there is one; the script with `--brief` | agents, order, parallelism, duration, tokens, findings, fix rounds, user decisions |
| `deep` | the same, with the full output of the script and single agent timelines | tool errors, files opened by several agents, rewritten cache, the steps of one agent |

The script reads the session transcripts that Claude Code keeps on this machine. It prints numbers and shortened excerpts, hides common secret formats and sends nothing anywhere. Run it from the project root and read its output, never the transcript files:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/collect.mjs" --list
node "${CLAUDE_SKILL_DIR}/scripts/collect.mjs" --brief [--session <id>]... [--since <ISO time>] [--until <ISO time>]
node "${CLAUDE_SKILL_DIR}/scripts/collect.mjs" [--session <id>]...
node "${CLAUDE_SKILL_DIR}/scripts/collect.mjs" --session <id> --agent <agent id>
```

1. The second form is the default mode; the last two are for `deep`. Without `--session` it takes this chat. For a run that continued in other chats, find them with `--list` and pass every id. When it is not clear which chats belong to the run, ask.
2. Everything from the last retro command on is left out. Use `--since` when the chat did something else before the run.
3. Deep only: open the timeline of at most three agents, the ones with the most errors, tokens or resumes.

If the conversation was compacted, or the run took several chats, say for which part you have numbers but no observations.

"Total" counts the context again with every request, so most of it is cache read, which costs a fraction of the other classes. Compare agents by cache write and output, and do not convert tokens to money.

## 2. Look back

Read the ledger first. For every proposal with status `applied`, check whether this run shows the promised effect, and set `Effect`. Known observations that came back matter more than new ones.

## 3. Assess

Per agent type:

| Question | Look for |
|---|---|
| What was hard? | `PARTIAL`, `BLOCKED`, resumes, repeated attempts, guard blocks, tool errors, wrong assumptions |
| What was easy? | finished in one run with nothing sent back; could a cheaper model do it? |
| What was duplicated? | the same files or searches as another agent, one finding from two reviewers |
| What did it miss? | a problem found by a later stage or the user that this agent should have caught; name both stages |
| Was the input right? | something it had to look up although the conductor knew it; input it never used |

For the whole run:

- **Order:** what ran in sequence without need, what ran in parallel and collided.
- **Review value:** per reviewer, findings accepted, declined and false, and how many only this reviewer found.
- **Fix rounds:** why each was needed: code, plan, spec, or a wrong finding.
- **Stops:** questions with an obvious default, and decisions taken without the user that they later corrected.
- **Conductor:** you ran the workflow, so judge your own part as strictly.
- **Cache** (deep): large rewrites after a pause.

## 4. Propose

At most five, strongest first. Each names the file, the exact change, the evidence, the expected effect and how the next retro will see it.

- An observation from one run becomes a proposal only when the cause is certain. Otherwise it goes to the ledger and waits for a second run.
- Prefer removing or shortening an instruction to adding a rule.
- Do not repeat a declined proposal without new evidence.
- Mark where each change belongs:
  - `project`: `CLAUDE.md`, the project's own agents, skills and scripts, the plan or spec habits. You can apply it.
  - `plugin`: an agent, skill or script of an installed plugin. Never edit the installed copy: it lives in a cache and the next update replaces it. Write the proposal as the text of an issue for the plugin's maintainer, without private code or names, for the user to post.

## 5. Write and report

1. Update the ledger as described in [references/ledger.md](references/ledger.md); create it when it is missing. It is made to be committed, so keep out secrets, personal data, transcript text and the user's messages.
2. Report in the chat as tables, about one screen:
   - **Run:** what it delivered, agents and runs, duration, tokens by class, the order as a chain (`∥` for parallel), user stops and how many were avoidable;
   - **Agents:** one row per type and one for the conductor: runs, cost (cache write / output), hard, easy, duplicated, missed;
   - **Earlier proposals:** ID, change, effect, when there are any;
   - **Proposals:** number, ledger ID, where (`project` or `plugin`), what to change, why, recommendation;
   - below the tables: what you could not see, and the question which proposals to apply.
3. When the user picks proposals, make exactly the `project` edits, print the issue text for the `plugin` ones, and update the statuses.
4. Remind the user that the ledger and the edits are not committed.
