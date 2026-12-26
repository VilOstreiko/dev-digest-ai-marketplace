set -euo pipefail
mkdir -p specs
echo '# Accounts app' > README.md
cat > specs/2026-03-02-password-reset.md <<'SPEC'
# Spec: Password reset
Spec ID: SPEC-2026-03-02-password-reset
Status: draft
Revision: 1
Packages: the whole project
Supersedes: none

## Problem and user
A user who forgot the password cannot get back into the account without help from support.

## Goals / Non-goals
- Goal: a user can set a new password without support.
- Non-goal: signing in without a password.

## User stories
- US-1: As a user, I want to request a reset link by email, so that I can set a new password.
- US-2: As a user, I want a used or old link to stop working, so that nobody else can use it.
- US-3: As a user, I want to be signed out on all other devices after a reset, so that an intruder loses access.

## Acceptance criteria (EARS)
- AC-1 (event-driven): WHEN a user requests a reset for a registered email address, the API shall send one email with a reset link to that address.
- AC-2 (unwanted behaviour): IF a reset link is older than 60 minutes, THEN the reset page shall show "This link has expired" and leave the password unchanged.
- AC-3 (unwanted behaviour): IF a reset link was already used, THEN the reset page shall show "This link was already used" and leave the password unchanged.
- AC-4 (event-driven): WHEN the user submits a new password with a valid link, the API shall replace the old password.

## Edge cases
- The link is opened twice: AC-3.

## Non-functional requirements
none

## Workflows and contracts
none

## Dependencies and rollout
none

## Inputs and provenance
- Email address and new password, from the user.

## Untrusted inputs
- The reset link: an old or used link is refused, AC-2 and AC-3.

## Open questions
none
SPEC
git init -q
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "docs: add draft spec"
