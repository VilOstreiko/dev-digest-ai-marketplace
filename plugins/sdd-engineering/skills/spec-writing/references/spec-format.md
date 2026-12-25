# Spec format

If the project already has its own spec format with acceptance criteria and a status, follow it and keep the numbering and status rules below.

## File

- One spec per feature: `YYYY-MM-DD-<feature-slug>.md` in a `specs/` folder, with today's date and a short kebab-case name.
- Spec ID: `SPEC-YYYY-MM-DD-<feature-slug>`, the same date and slug.
- More than about 25 ACs means more than one feature: split the spec.

## Template

```md
# Spec: <feature name>
Spec ID: SPEC-YYYY-MM-DD-<feature-slug>
Status: draft
Revision: 1
Packages: <package, package> | the whole project
Supersedes: <link to the replaced spec> | none

## Problem and user
## Goals / Non-goals
## User stories
## Acceptance criteria (EARS)
## Edge cases
## Non-functional requirements
## Workflows and contracts
## Dependencies and rollout
## Inputs and provenance
## Untrusted inputs
## Open questions
```

| Section | Content |
|---|---|
| Problem and user | who has the problem, what it costs them today, what changes |
| Goals / Non-goals | measurable goals; plausible expectations that are deliberately out |
| User stories | `US-n: As a <user>, I want <capability>, so that <outcome>.` |
| Acceptance criteria | `AC-n (<pattern>): <sentence>` |
| Edge cases | each case with its AC, or "Open question n" |
| Non-functional requirements | performance, limits, accessibility, cost, observability, with numbers |
| Workflows and contracts | only for a multi-step flow or a boundary between packages or services: `mermaid` diagrams and the contracts; otherwise "none" |
| Dependencies and rollout | other specs, a feature flag and its default, existing data, the order of shipping; otherwise "none" |
| Inputs and provenance | every input and where it comes from |
| Untrusted inputs | the inputs above that must not be trusted, each with its risk and the AC that guards it |
| Open questions | numbered, blocking or non-blocking, with a suggested default, each matching a marker in the text |

## Status

`draft` → `approved` → `implemented`, or `superseded by <link>` when a newer spec replaces it.

- Only the user approves. A spec with a `[NEEDS CLARIFICATION` marker cannot be approved.
- `implemented` is set after the feature is merged.

## Numbering

- `AC-1`, `AC-2`, … in order of writing. Never reuse a number inside a spec.
- In a `draft` an AC may be rewritten, split or removed; a removed one leaves a gap.
- After the approval, plans and tests cite the numbers, so an AC changes only through a revision.
- After the merge the ACs are frozen. A changed requirement is a new spec that supersedes this one and says which ACs it replaces.

## Revisions

While the feature is not merged, a gap found during planning or implementation is fixed in the same spec, at the user's request:

1. Set `Status: draft` and raise `Revision:` by one.
2. Edit only the affected ACs and the sections that depend on them:
   - changed: same number, revision in the label, `AC-3 (event-driven, rev 2): …`;
   - added: the next free number;
   - removed: `AC-5 (withdrawn, rev 2): <reason>`.
3. Add a line under `## Revisions`, the last section: `- Revision 2 (YYYY-MM-DD): changed AC-3, added AC-12, withdrew AC-5; <why>`.
4. The user approves the spec again, and the planner updates the plan for the changed ACs.
