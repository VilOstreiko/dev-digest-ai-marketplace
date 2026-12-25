# Worked example

An illustrative spec. It is still `draft`, because two markers are open. The feature, the endpoint and the numbers are invented.

````md
# Spec: Cancel a running export
Spec ID: SPEC-2026-03-02-cancel-export
Status: draft
Revision: 1
Packages: api, web
Supersedes: none

## Problem and user
An accountant who starts an export for the wrong year has to wait until it ends, often several minutes, before a new one can start. They need to stop an export they no longer want.

## Goals / Non-goals
- Goal: a running export can be stopped from the export page, and the next one can start at once.
- Goal: the user always sees whether an export ended, failed or was cancelled.
- Non-goal: pausing and resuming an export.
- Non-goal: cancelling scheduled exports.

## User stories
- US-1: As an accountant, I want to cancel a running export, so that I can start the right one.
- US-2: As an accountant, I want to see that an export was cancelled, so that I do not look for its file.

## Acceptance criteria (EARS)
- AC-1 (state-driven): WHILE an export is queued or running, the export page shall show a Cancel button for it.
- AC-2 (event-driven): WHEN the user confirms Cancel, the API shall set the export to `cancelling` and respond within 1 s.
- AC-3 (event-driven): WHEN an export becomes `cancelling`, the export job shall write no further rows.
- AC-4 (event-driven): WHEN the export job has stopped, the export job shall set the export to `cancelled`.
- AC-5 (state-driven): WHILE an export is `cancelling`, the export page shall show "Cancelling…" and a disabled Cancel button.
- AC-6 (unwanted behaviour): IF the user cancels an export that has already ended, THEN the API shall respond with 409 and the final status.
- AC-7 (unwanted behaviour): IF an export stays `cancelling` for more than 60 s, THEN the export job shall set it to `cancelled`.
- AC-8 (event-driven): WHEN an export becomes `cancelled`, the export job shall delete its partial file.
- AC-9 (unwanted behaviour): IF the export in the request belongs to another account, THEN the API shall respond with [NEEDS CLARIFICATION: 404 or 403?].

## Edge cases
- Cancel clicked twice → AC-5, AC-6.
- The export ends between the click and the request → AC-6.
- The job does not react → AC-7.
- Two browser tabs → [NEEDS CLARIFICATION: does the second tab show "Cancelling…" without a reload?] (Open question 2).

## Non-functional requirements
- Cancel responds within 1 s (AC-2).

## Workflows and contracts
```mermaid
sequenceDiagram
  actor U as Accountant
  participant W as Export page
  participant A as API
  participant J as Export job
  U->>W: Cancel, confirm
  W->>A: POST /exports/:id/cancel
  A-->>W: 202 {status: "cancelling"}
  A->>J: stop
  J->>J: delete the partial file
  J-->>A: status "cancelled"
  W->>A: next status request
  A-->>W: status "cancelled"
```
- `POST /exports/:id/cancel` → `202 {status: "cancelling"}`; `409 {status: <final>}` when the export has ended; `404` for an unknown export.
- The export status gains `cancelling` and `cancelled`. The export page and the export list consume it.

## Dependencies and rollout
none

## Inputs and provenance
- Cancel request: the user, on the export page.
- Export status: stored by the API and the export job.

## Untrusted inputs
- Export id in the request: may belong to another account → AC-9.

## Open questions
1. Does a cancel for another account's export return 404 or 403? Default: 404, so that ids are not revealed. Blocking.
2. Does a second tab show "Cancelling…" without a reload? Default: yes, with its next status request. Non-blocking.
````

The coverage table in the report:

| Item | ACs |
|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-5 |
| US-2 | AC-4, AC-8 |
| Edge: double click | AC-5, AC-6 |
| Edge: ends before the request | AC-6 |
| Edge: job does not react | AC-7 |
| Edge: two tabs | Open question 2 |
| Untrusted: export id | AC-9, Open question 1 |
