---
description: The plan verifier reads the ACs from the spec and reports the one the plan forgot
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---
Use the sdd-engineering:plan-verifier agent with the plan docs/plans/discount.md and the base ref base. There are no check results. Show me its status, its summary and its traceability matrix.
