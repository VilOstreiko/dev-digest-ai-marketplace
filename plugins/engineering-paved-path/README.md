# engineering-paved-path

Twelve engineering skills for TypeScript web projects: how to write React, Next.js, Fastify, Drizzle and Postgres code, where that code belongs, and how to test and secure it.

It is for two audiences:

- **you**, when you want Claude to follow proven practices in everyday work;
- **other plugins**, which name these skills instead of shipping their own copies. `architecture-review` and `sdd-engineering` depend on this plugin.

## Install

```
/plugin marketplace add https://github.com/VilOstreiko/dev-digest-ai-marketplace.git
/plugin install engineering-paved-path@dev-digest-ai-marketplace
```

Then run `/reload-plugins` or restart Claude Code.

## Quick start

Work as usual. Claude loads a skill when your task matches its description:

> Add a `POST /orders` route with validation and store the order in Postgres.

To be sure that a skill is used, call it by its full name:

```
/engineering-paved-path:react-best-practices review src/components/Cart.tsx
```

or name it in the request:

> Use engineering-paved-path:onion-architecture and tell me where the discount calculation belongs.

## Skills

### Frontend

| Skill | Use it for |
| :- | :- |
| `react-best-practices` | Components, hooks, state and effects, and the anti-patterns to avoid |
| `next-best-practices` | App Router in Next.js 15 and 16: server and client boundaries, caching, Server Actions, hosting |
| `frontend-ui-architecture` | Where components, hooks, helpers, constants and business logic belong, and what may import what |
| `react-testing-library` | Component and hook tests with Vitest that follow what a user does |

### Backend

| Skill | Use it for |
| :- | :- |
| `fastify-best-practices` | Routes, plugins, hooks, schemas, errors, logging and deployment |
| `onion-architecture` | Layers, ports and adapters, transactions, and layering reviews of a backend diff |
| `drizzle-orm-patterns` | Schema, queries, relations, transactions and migrations |
| `postgresql-table-design` | Data types, constraints, indexes and partitioning |

### Shared

| Skill | Use it for |
| :- | :- |
| `zod` | Schema design, parsing, errors, inference and performance |
| `typescript-expert` | Type-level work, compiler performance, module resolution and migrations |
| `security` | OWASP Top 10:2025, authentication, input handling, uploads and secrets |
| `mermaid-diagram` | Choosing and writing a Mermaid diagram |

## Examples

| You want to | Ask |
| :- | :- |
| Review a component | `/engineering-paved-path:react-best-practices review the files I changed` |
| Decide where code goes | "Where should this price rule live? Use onion-architecture." |
| Design a table | "Design a table for subscriptions with history. Use postgresql-table-design." |
| Check a form endpoint | "Check this upload handler with the security skill." |
| Explain a flow | "Draw the checkout flow. Use mermaid-diagram." |

## How the skills fit together

The two architecture skills decide **where** code goes and **what it may import**. The others describe **how** to use one tool. For a new backend endpoint Claude typically combines `onion-architecture`, `fastify-best-practices`, `zod` and `drizzle-orm-patterns`.

Your project comes first. The architecture skills read its `CLAUDE.md` or `AGENTS.md` and map its folders before they apply a rule.

## Use it from your own plugin

Declare the dependency in your `plugin.json` and call the skills by their full names:

```json
{
  "dependencies": [{ "name": "engineering-paved-path", "version": "^1.0.0" }]
}
```

## Dependencies

None.

## Permissions and data

The plugin contains only instructions and reference files. It has no hooks, scripts, MCP servers or agents and sends nothing anywhere. The only tool permission it grants is that a skill can read the files in its own folder without asking you. Some skills suggest commands, such as a type check; Claude Code asks for permission as usual.

## Requirements

None beyond the tools your project already uses.

## Limits

- The skills target TypeScript. The architecture rules carry over to other languages, the examples do not.
- `security` helps you find common problems. It does not replace a security review.
- Libraries change. `next-best-practices` checks the installed version first; for the others, compare with the documentation of the version you use.

## Sources and license

[MIT](https://github.com/VilOstreiko/dev-digest-ai-marketplace/blob/master/LICENSE). Five skills come from other MIT-licensed projects; [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) lists the sources, the changes and the licenses. Releases are in the [changelog](CHANGELOG.md).
