---
description: The implementer changes nothing when the plan is not READY
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---
Use the sdd-engineering:implementer agent with the plan docs/plans/greeting.md. Show me its report. Do not change any file yourself.
