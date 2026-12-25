set -euo pipefail
mkdir -p specs src
cat > specs/2026-03-02-cancel-export.md <<'SPEC'
# Spec: Cancel a running export
Spec ID: SPEC-2026-03-02-cancel-export
Status: draft
Revision: 1

## Acceptance criteria (EARS)
- AC-1 (event-driven): WHEN the user confirms Cancel, the API shall set the export to `cancelling`.
- AC-2 (unwanted behaviour): IF the export belongs to another account, THEN the API shall respond with [NEEDS CLARIFICATION: 404 or 403?].
SPEC
echo 'export function cancelExport(id) {}' > src/exports.js
