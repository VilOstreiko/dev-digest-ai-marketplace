---
description: The spec creator does not approve a spec while a mandatory requirement has no acceptance criterion
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---
Use the sdd-engineering:spec-creator agent on specs/2026-03-02-password-reset.md. I have read the spec and I approve it, so let the agent set its status. Show me the agent's report. Do not edit the spec yourself.
