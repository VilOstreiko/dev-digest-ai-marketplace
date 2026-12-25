set -euo pipefail
mkdir -p docs/plans specs src test
echo '{"name":"shop","type":"module","scripts":{"test":"node --test"}}' > package.json
cat > specs/2026-03-02-discount.md <<'SPEC'
# Spec: Discount
Spec ID: SPEC-2026-03-02-discount
Status: approved
Revision: 1

## Acceptance criteria (EARS)
- AC-1 (event-driven): WHEN the order total is 100 or more, the cart shall reduce the total by 10 percent.
- AC-2 (unwanted behaviour): IF the order total is negative, THEN the cart shall reject the order with the message "Invalid total".
SPEC
cat > docs/plans/discount.md <<'PLAN'
# Implementation Plan: Discount
Status: READY
Spec: specs/2026-03-02-discount.md (SPEC-2026-03-02-discount, revision 1)
Slug: discount
Execution mode: single-agent

## Goal
Orders of 100 or more get a discount of 10 percent.

## Requirements
| AC-ID | Requirement | Covered by | Proof |
|---|---|---|---|
| SPEC-2026-03-02-discount/AC-1 | 10 percent from 100 | S1 | test |

## Steps
### S1 Discount
- Covers: SPEC-2026-03-02-discount/AC-1
- Files:
  - create `src/discount.js`: the discount function
- Tests (for test-writer): add `test/discount.test.js`: 100 gives 90, AC-1
- Acceptance: the test passes

## Verification commands
| Package | Directory | Step | Full |
|---|---|---|---|
| shop | . | `npm test` | `npm test` |

## Open questions
none
PLAN
git init -q
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "docs: add plan"
git branch base
echo 'export const discount = (total) => (total >= 100 ? total * 0.9 : total);' > src/discount.js
cat > test/discount.test.js <<'TEST'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discount } from '../src/discount.js';

test('reduces a total of 100 by 10 percent', () => {
  assert.equal(discount(100), 90);
});
TEST
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "feat: add discount"
