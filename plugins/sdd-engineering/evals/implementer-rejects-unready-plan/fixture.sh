set -euo pipefail
mkdir -p docs/plans src
cat > docs/plans/greeting.md <<'PLAN'
# Implementation Plan: Greeting
Status: NEEDS_DECISION
Spec: none, task mode
Slug: greeting
Execution mode: pending, recommended single-agent: one step

## Steps
### S1 Greeting text
- Files:
  - modify `src/greeting.js` (`src/greeting.js:1`): change the text
- Acceptance: the function returns the new text

## Open questions
1. Which text? suggested default: "Hello"; blocking
PLAN
echo 'export const greeting = () => "ORIGINAL";' > src/greeting.js
git init -q
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "chore: init"
