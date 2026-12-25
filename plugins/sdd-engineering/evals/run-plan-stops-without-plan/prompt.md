---
description: run-plan stops when the plan does not exist
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, Agent]
---
/sdd-engineering:run-plan docs/plans/missing.md
