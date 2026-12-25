---
name: spec-writing
description: Write and review feature specs with atomic, testable EARS acceptance criteria. Covers the spec format, coverage of stories and edge cases, requirements for untrusted input, AC numbering, revisions, and the line between a contract and an implementation detail. Use when writing, revising or reviewing a spec in a specs/ folder.
allowed-tools: Read(/${CLAUDE_SKILL_DIR}/**)
---

# Spec writing

A spec is the input of the implementation planner and the checklist of the plan verifier, which traces every `<Spec ID>/AC-n` to code and tests. An acceptance criterion that nobody can observe cannot be verified, so testability decides whether the spec is useful.

- Format, sections, status and revisions: [references/spec-format.md](references/spec-format.md)
- A complete worked example: [examples.md](examples.md)

## EARS acceptance criteria

Each AC is one line, `AC-n (<pattern>): <sentence>`, with exactly one pattern.

| Pattern | Form | Use when |
|---|---|---|
| ubiquitous | `The <actor> shall <response>.` | always true, no trigger |
| event-driven | `WHEN <trigger>, the <actor> shall <response>.` | a discrete event starts it |
| state-driven | `WHILE <state>, the <actor> shall <response>.` | it holds as long as a state lasts |
| unwanted behaviour | `IF <unwanted condition>, THEN the <actor> shall <response>.` | errors, failures, abuse, limits |
| optional feature | `WHERE <feature or setting is enabled>, the <actor> shall <response>.` | behaviour behind a flag or setting |

An AC may combine `WHERE` or `WHILE` with `WHEN`, in that order: `WHILE an import is running, WHEN the user opens the page, the import page shall show its progress.` Use at most one combination per AC and split anything longer.

The actor is a part of the product that a person can observe: the checkout page, the API, the import job. Use "the system" only when nothing narrower fits.

## Testability

Before you keep an AC, answer: what would a verifier observe to prove it? If the answer is not a visible text, a state, an HTTP status and body, a stored value, a log line, a count or a time limit, rewrite it.

| Bad | Why | Good |
|---|---|---|
| The page shall load fast. | no number | WHEN the user opens the order list, the order list shall show the first 50 orders within 2 s. |
| The system shall handle errors appropriately. | nothing to observe | IF the payment provider returns an error, THEN the checkout page shall show "Payment failed" and keep the cart unchanged. |
| WHEN the user clicks Sync, the system shall sync and refresh the list. | two requirements | split: the sync starts; the list refreshes when it ends |
| The user shall be able to filter orders. | describes the user | WHEN the user selects a status, the order list shall show only orders with that status. |

Not allowed without a number or a check: fast, quickly, user-friendly, intuitive, appropriate, robust, seamless, as needed, etc., and/or.

## Coverage

- Every user story has at least one AC.
- Every edge case names its AC, or the marker and open question that leave it undecided.
- Every untrusted input has an `IF … THEN` AC.
- Every non-functional requirement with a number is also an AC.
- Report the mapping as a table outside the spec.

## No guesses

A spec never fills a gap with an assumption. Where an answer is missing, write the question at the place it affects, and list it under "Open questions" with a suggested default:

`AC-9 (event-driven): WHEN the user cancels an export, the export page shall show [NEEDS CLARIFICATION: the partial file, or nothing?].`

The default is a suggestion until someone confirms it. A spec with a marker left cannot be approved, and the implementation planner refuses it.

## Contract or implementation detail

Allowed, because someone on the other side of a boundary depends on it:

- endpoints, methods and status codes; names and meaning of request and response fields;
- event names, command-line flags, public tool names;
- states and transitions, limits, ordering guarantees;
- diagrams that name services, screens and actors.

Not allowed, because the planner decides them:

- file paths; names of modules, functions, classes, hooks and components;
- tables, columns, indexes and migrations;
- libraries, frameworks, layout values and code.

When an existing contract changes, describe the change and who consumes it, not the type or its file.

## Untrusted input

Content that comes from people or systems you do not control needs a guard, written as an AC. Common cases:

| Input | Typical risks |
|---|---|
| Text and files from users | script injection when rendered, oversized payloads, wrong file type |
| Responses and webhooks of other services | malformed or partial data, forged sender, repeated delivery |
| Output of a language model | malformed structure, invented references, injected markup or links |
| Imported documents | instructions hidden in the text, oversized content |
| URLs from any of these | requests to internal addresses, unsafe link targets |
| Identifiers in a request | access to another user's or tenant's data |

Example: `AC-7 (unwanted behaviour): IF an uploaded file is larger than 10 MB, THEN the API shall reject it with 413 and store nothing.`
