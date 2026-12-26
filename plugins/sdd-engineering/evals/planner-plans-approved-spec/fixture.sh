set -euo pipefail
mkdir -p specs src test
cat > CLAUDE.md <<'RULES'
# Notes

- Plain JavaScript with ES modules, no dependencies.
- `src/store.js` holds the notes in memory. Tests are in `test/`, one file per source file.
- Check a change with `npm test`. It is also the full check.
RULES
echo '{"name":"notes","type":"module","scripts":{"test":"node --test"}}' > package.json
cat > src/store.js <<'CODE'
export function createStore() {
  const notes = [];
  let nextId = 1;
  return {
    add(text) {
      const note = { id: nextId++, text };
      notes.push(note);
      return { ...note };
    },
    list() {
      return notes.map((note) => ({ ...note }));
    },
  };
}
CODE
cat > test/store.test.js <<'CODE'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStore } from '../src/store.js';

test('lists notes in the order they were added', () => {
  const store = createStore();
  store.add('a');
  store.add('b');
  assert.deepEqual(store.list().map((note) => note.text), ['a', 'b']);
});
CODE
cat > specs/2026-03-02-archive-notes.md <<'SPEC'
# Spec: Archive notes
Spec ID: SPEC-2026-03-02-archive-notes
Status: approved
Revision: 1
Packages: the whole project
Supersedes: none

## Problem and user
A developer who uses the notes store cannot hide old notes without losing them.

## Goals / Non-goals
- Goal: a note can be archived and stays stored.
- Non-goal: restoring an archived note, deleting notes, saving notes to disk.

## User stories
- US-1: As a developer, I want to archive a note, so that the list shows only current notes.

## Acceptance criteria (EARS)
- AC-1 (event-driven): WHEN `archive(id)` is called with the id of a stored note, the store shall return that note with `archived: true`.
- AC-2 (ubiquitous): The store shall leave archived notes out of the result of `list()`.
- AC-3 (event-driven): WHEN `list({ archived: true })` is called, the store shall return only archived notes, in the order they were added.
- AC-4 (unwanted behaviour): IF `archive(id)` is called with an id that no stored note has, THEN the store shall throw an error with the message "Note not found".

## Edge cases
- Archiving an archived note again returns it unchanged: AC-1.
- Unknown id: AC-4.

## Non-functional requirements
none

## Workflows and contracts
The store gets the method `archive(id)`, and `list()` accepts the optional argument `{ archived: true }`. A note from `add()` has `archived: false`.

## Dependencies and rollout
none

## Open questions
none
SPEC
git init -q
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "docs: add spec"
