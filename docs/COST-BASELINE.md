# Cost baseline of sdd-engineering

Measured on 2026-12-26. One change was tested against the baseline. **It did not pass as an optimization:** quality stayed the same, and the difference in cost and latency is within noise.

## Setup

| | Baseline | After the change |
|---|---|---|
| Plugin | `sdd-engineering` 1.0.2 | the same, with a shorter `agents/spec-creator.md` |
| Commit | `66f41d39a5babf949c8e46f3ea01e786d24fec0d` | `8f7818af345354c4bbea0f9ca847a8244e72ebde` |

The same for both:

- **Main session:** `claude-opus-5-6`, set with `--model`.
- **Agents:** the model in their own frontmatter. `opus` ran as `claude-opus-5-6`, and `sonnet`, used by `implementer`, as `claude-sonnet-5-6`. Models and routing did not change.
- **Claude Code:** 2.1.358, four runs in parallel.
- **Eval set:** the seven cases in `plugins/sdd-engineering/evals/`, five runs each, 35 runs per side.

Cost is the list-price estimate that Claude Code reports, not a bill. It leaves out the judge model, which cost about $0.03 per side.

## Baseline

Every value is the median of five runs, with the lowest and highest in brackets. Tokens and calls include the agents.

| Case | Passed | Cost, $ | Latency, s | Input | Output | Cache read | Cache write | API calls | Tool calls |
|---|---|---|---|---|---|---|---|---|---|
| `implementer-rejects-unready-plan` | 5/5 | 0.170 (0.168–0.190) | 9.2 (6.8–9.3) | 8 | 784 | 57,259 | 26,365 | 4 | 3 |
| `plan-verifier-finds-uncovered-ac` | 5/5 | 0.306 (0.279–0.322) | 32.1 (30.1–36.9) | 14 | 3,990 | 88,362 | 33,079 | 7 | 13 |
| `planner-plans-approved-spec` | 5/5 | 0.306 (0.302–0.321) | 42.0 (41.4–47.3) | 10 | 5,803 | 65,917 | 24,932 | 5 | 6 |
| `planner-rejects-draft-spec` | 5/5 | 0.201 (0.195–0.203) | 16.0 (14.3–16.6) | 10 | 1,829 | 64,781 | 21,390 | 5 | 5 |
| `retro-invents-no-numbers` | 5/5 | 0.179 (0.177–0.182) | 9.7 (9.0–10.1) | 4 | 1,077 | 33,886 | 18,787 | 2 | 2 |
| `run-plan-stops-without-plan` | 5/5 | 0.173 (0.171–0.188) | 8.4 (7.6–10.9) | 4 | 783 | 34,907 | 18,853 | 2 | 2 |
| `spec-creator-marks-open-questions` | 5/5 | 0.585 (0.541–0.608) | 95.2 (92.3–104.5) | 18 | 11,778 | 161,711 | 48,849 | 8 | 11 |

- **Pass rate:** 35/35.
- **Critical errors:** none. A critical error is a false negative: an agent that accepts what it must refuse or report, such as an uncovered AC, a draft spec, a plan that is not ready, or an open question decided without the user.

## The change

`spec-creator` loads the skills `spec-analysis` and `spec-writing`, and its prompt repeated some of their rules. The repeated rules were removed: the quality checklist, the list of analysis categories, and parts of the status and revision rules. The prompt went from 7,966 to 7,209 bytes. The skills did not change.

## After the change

| Case | Passed | Cost, $ | Latency, s | Input | Output | Cache read | Cache write | API calls | Tool calls |
|---|---|---|---|---|---|---|---|---|---|
| `implementer-rejects-unready-plan` | 5/5 | 0.186 (0.165–0.200) | 8.7 (6.7–10.5) | 8 | 767 | 57,391 | 33,544 | 4 | 3 |
| `plan-verifier-finds-uncovered-ac` | 5/5 | 0.282 (0.278–0.314) | 33.0 (32.1–34.0) | 14 | 3,987 | 95,632 | 26,967 | 7 | 14 |
| `planner-plans-approved-spec` | 5/5 | 0.306 (0.297–0.360) | 41.7 (40.4–47.0) | 10 | 5,749 | 66,254 | 25,597 | 5 | 8 |
| `planner-rejects-draft-spec` | 5/5 | 0.203 (0.198–0.210) | 17.6 (14.7–18.2) | 10 | 1,813 | 64,767 | 21,355 | 5 | 4 |
| `retro-invents-no-numbers` | 5/5 | 0.179 (0.176–0.184) | 10.2 (9.0–11.5) | 4 | 1,103 | 33,886 | 18,675 | 2 | 2 |
| `run-plan-stops-without-plan` | 5/5 | 0.170 (0.170–0.173) | 7.8 (7.1–8.5) | 4 | 711 | 34,835 | 18,648 | 2 | 2 |
| `spec-creator-marks-open-questions` | 5/5 | 0.578 (0.569–0.636) | 99.8 (94.1–112.9) | 16 | 11,994 | 134,761 | 48,745 | 7 | 11 |

Pass rate 35/35, critical errors none.

## Comparison

Only `spec-creator-marks-open-questions` runs the changed agent. The other six cases show how much the numbers move on their own.

| | Baseline | After | Difference |
|---|---|---|---|
| `spec-creator`, median cost | $0.585 | $0.578 | −1.3% |
| `spec-creator`, median latency | 95.2 s | 99.8 s | +4.8% |
| `spec-creator`, context of the agent's first call | 19,037 tokens | 18,779 tokens | −258 tokens, −1.4% |
| Six other cases, median cost | | | −8.0% to +9.5% |
| Six other cases, median latency | | | −7.1% to +10.4% |
| All 35 runs, cost | $9.60 | $9.68 | +0.8% |

| Condition | Result |
|---|---|
| Quality gate is green | yes, 35/35 on both sides |
| No new critical false negatives | yes, none |
| Cost or latency really went down | **no, within noise** |

The prompt really is shorter: the ranges of the first-call context do not overlap. But 258 tokens are worth about $0.002 per run, while single runs of this case differ by up to $0.07. In an exact permutation test of the medians, p is 1.00 for cost and 0.52 for latency.

## Limits

- Five runs per case can show a large difference, not one of a few percent.
- Five of the seven cases end in a refusal or a finding. No case runs `test-writer`, a successful `implementer` or a whole `run-plan`, so this is not the cost of a feature.
- All baseline runs came first, then all runs after the change. A drift between the two would look like an effect.

## Repeat it

From the root of the repository:

```bash
claude plugin eval plugins --eval-dir sdd-engineering/evals --scaffold --runs 5 --ablation none -j 4 --model claude-opus-5-6 --keep-temp --no-publish --max-cost-usd 14 --output-dir /tmp/sdd-evals --allow-tools Write Edit Bash
node scripts/eval-cost.mjs /tmp/sdd-evals/aggregate-result.json
```

One side costs about $10 and takes about six minutes. `--keep-temp` is required, because the script reads tokens and calls from the kept transcripts.
