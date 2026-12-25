---
name: spec-analysis
description: Find the gaps in a feature request before its spec is written. Walks six clarification categories (data and loading, display and sorting, interactions, state and persistence, feedback, edge cases), checks the sources against each other and the code, and turns each gap into one numbered decision with evidence and a default. Use in the analysis pass of spec writing, or when reviewing a ticket or design for gaps.
---

# Spec analysis

The goal is a short list of decisions that the user can answer by number, so that the spec is written once. Report only what is missing, unclear or contradictory. Do not repeat what the sources already settle.

## The six categories

Walk all six. Every decision carries the tag of its category. A category with nothing to ask is still reported, with one line that says why the sources settle it. Skip questions that do not fit the product: a command-line tool has no loading spinner, but it has progress output.

### 1. Data and loading `[data]`

- where each piece of data comes from: the user, a database, an API, another service, settings; whether that path exists today;
- when it is loaded: with the page, on demand, by polling, in a background job; how old it may be;
- failures: network, server, rate limit, timeout, malformed response, missing credentials, feature flag off;
- shared contracts: every consumer that must accept a new field, status or enum value.

### 2. Display and sorting `[display]`

- fields, grouping, default order and what breaks ties;
- states: loading, loaded, empty, error, partial;
- long text, large counts, truncation, small screens;
- consistency with existing screens: wording, icons, placement. Colour is never the only signal.

### 3. Interactions `[interactions]`

- every action, where it is and who may use it; keyboard access, focus order, names for screen readers;
- actions that cost money or destroy data, and whether they are confirmed or can be undone;
- the same action from elsewhere: another tab, an API client, a background job;
- how a user discovers the feature.

### 4. State and persistence `[state]`

- what survives a reload, a new session, a new version of the data;
- the scope: per user, team, account or device;
- retention and cleanup; what happens when a referenced object is deleted;
- idempotency: what repeating the same request does.

### 5. Feedback `[feedback]`

- pending, success and failure after every action; nothing fails silently;
- progress of long work, and what a user sees who leaves and returns;
- error messages that say what happened and what to do next;
- cost or usage, for paid actions.

### 6. Edge cases `[edge]`

- first use, with nothing configured;
- large volumes;
- concurrency: double submits, two tabs, an action that races a background change;
- partial data: work that failed halfway, a service that answered for some items only.

## Cross-checks

- Description, designs and ticket against each other: contradictions, and things only one of them mentions.
- Sources against the system: behaviour, endpoints or states that the sources assume but the code does not have, or has differently.
- The new spec against existing specs: overlaps, and whether it supersedes one.

## Turning gaps into decisions

- One decision per number. Mark it `[blocking]` when its answers lead to different behaviour, contracts or data.
- Each has evidence (a screenshot, `path:line`, a ticket field, a research report, or "Inference:"), a suggested default, and the section it lands in.
- Blocking ones first, then by effect on the user. At most ten per round; the rest wait.
- A question that needs evidence you cannot gather quickly becomes a research request, not a decision.
- Estimate the number of ACs. Above about 25, propose the split as a decision now, not after the spec is written.

## Unanswered decisions

An answer, including "use the default", settles a decision. One left unanswered goes into the spec as `[NEEDS CLARIFICATION: <question>]` at the place it affects, and under "Open questions" with its default. It never becomes an assumption.
