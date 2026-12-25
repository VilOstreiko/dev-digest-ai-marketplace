---
name: onion-architecture
description: Onion Architecture (ports and adapters, inward-only dependencies) for TypeScript and Node backends, with examples for Fastify, Drizzle ORM, zod and Postgres. Use whenever writing, moving or reviewing backend code, such as a new module, route, service or use case, repository, adapter, port, mapper, transaction or domain error, and whenever the question is "where should this go", "can this import that", "should the route query the DB" or "how do I inject this", or a backend change needs a layering review, even if the user never says "onion" or "architecture". Not for frontend code (use frontend-ui-architecture).
allowed-tools: Read(/${CLAUDE_SKILL_DIR}/**)
---

# Onion Architecture

Business logic must not know how it is delivered (HTTP), stored (SQL) or which vendor answers (payments, email, an LLM). When that holds, use cases are testable with fakes, adapters are swappable, and a schema or SDK change stays inside one file. Sources behind the rules are in [README.md](README.md).

## Before you apply it

The conventions of the repository you are in win over the generic rules here.

1. Read the project's `CLAUDE.md` or `AGENTS.md`, its architecture documents and any import-lint configuration (dependency-cruiser, `eslint-plugin-boundaries`, `import/no-restricted-paths`).
2. Map the project's folders to the rings below. The paths in this skill are an example layout, not a requirement: a project may call its use cases `application/` or its adapters `infrastructure/`.
3. If the project deliberately uses another architecture (plain MVC, transaction scripts, vertical slices without layers), say so and follow it. Do not introduce rings as a side effect of another task.

## The rings

Dependencies point **inward only**. An inner ring never imports an outer one, not even a type.

| Ring | Holds | Example location | May import |
|---|---|---|---|
| 1. Domain | entities, value objects, pure rules and calculations, domain errors | `modules/<m>/domain.ts` (or `domain/`) | other domain code, shared contract types |
| 2. Application | use cases, repository and SDK **ports** | `modules/<m>/service.ts`, `modules/<m>/ports.ts`, shared ports in `src/ports/` | rings 1–2 |
| 3. Infrastructure | repositories with row↔domain mappers, SDK adapters, db client and schema | `modules/<m>/repository.ts`, `src/adapters/*`, `src/db/*` | rings 1–3, the ORM, SDKs |
| 4. Delivery | routes, plugins, request schemas, DTO mapping, error→HTTP | `modules/<m>/routes.ts`, the error handler in `src/app.ts` | rings 1–2 (calls use cases) |
| Root | composition root: builds the object graph once | `src/container.ts`, `src/app.ts`, `src/server.ts` | everything |

A package of API contracts shared with other applications is a kernel: every ring may import it, and it imports nothing from the backend.

## Where does this code go?

Ask in order, stop at the first yes:

1. Does it decide something about the business with no I/O (a price, eligibility, a state transition)? → **Domain**.
2. Does it orchestrate a user action: load, decide, save, call a port? → **Use case**.
3. Does it describe what the use case needs from the outside (persist X, charge a card, read a file)? → **Port**.
4. Does it talk to a database, an SDK, the filesystem or a process? → **Adapter** or repository.
5. Does it parse HTTP input, pick a status code or shape a response? → **Route**.
6. Does it `new` something or choose an implementation? → **Composition root**.

## Hard rules (what review blocks on)

1. Use cases, ports and domain code import nothing from the web framework, the ORM, the database driver, `src/db/*`, `src/adapters/*`, vendor SDKs, `node:fs` or `node:child_process`.
2. Routes never touch the database client, the schema or a repository. A handler parses input, calls **one** use case and maps the result.
3. Routes never call adapters or ports, neither by import nor through a container. The HTTP adapter drives the application; it does not drive other adapters.
4. Repositories implement a port and return domain types. ORM row types and schemas generated from tables never leave ring 3.
5. Use cases receive their repositories and ports through the constructor (or function arguments). Only the composition root uses `new` on adapters and repositories.
6. Transactions are opened by the use case through a port. Repositories accept an executor and never start a transaction themselves.
7. Domain and application throw typed domain errors with no HTTP knowledge. One error handler in the delivery ring owns status codes. SDK errors are translated inside their adapter.
8. Adapters never import feature modules. A module never imports another module's repository or internals; share through a port or the module's public facade.

Pragmatism matters as much as purity: do not add a pass-through layer that does nothing. A read-only endpoint may be route → use case → repository with a trivial use case. What is not fine is skipping a ring or pointing a dependency outward.

## Workflow: writing backend code

1. Classify every file you are about to create or change by ring.
2. Open only the reference files for the rings you touch:
   - route, plugin, request schema → [references/fastify-delivery.md](references/fastify-delivery.md)
   - use case, ports, constructor injection → [references/application-and-ports.md](references/application-and-ports.md)
   - entity, value object, pure rule → [references/domain.md](references/domain.md)
   - repository, mapper, row types → [references/drizzle-persistence.md](references/drizzle-persistence.md)
   - a write across several repositories → [references/transactions.md](references/transactions.md)
   - SDK adapter → [references/adapters.md](references/adapters.md)
   - parsing external input → [references/zod-boundaries.md](references/zod-boundaries.md)
   - errors → [references/errors.md](references/errors.md)
   - wiring → [references/composition-root.md](references/composition-root.md)
   - tests → [references/testing.md](references/testing.md)
3. For a new module, follow the worked example in [references/examples.md](references/examples.md).
4. Before you import a building block that a reference shows (`TransactionRunner`, `DomainError`, a container getter), check that the project has it. If it does not, create it only in the change that needs it.
5. Run the project's own typecheck, architecture lint and tests. If there is no architecture lint, [references/enforcement.md](references/enforcement.md) shows how to add one; propose it, do not add it unasked.

## Existing violations

Most codebases have some. Fix on touch: when a task already changes the file, fix the violation in the code path you touch if it is small and local; otherwise leave it and say so. Never extend one: another query in a route that already queries the database is a new finding.

## Workflow: reviewing a diff

1. Run the project's architecture lint, if it has one. Each reported rule is a finding.
2. Walk the diff file by file: classify the file's ring, then check its imports and its responsibilities against the hard rules. Imports are mechanical; responsibilities (business logic in a route, HTTP codes in the domain) need reading.
3. Report as a **numbered list**, most severe first, one decision per number:

   ```
   1. [introduced] src/modules/orders/service.ts:12 — imports the ORM (rule 1).
      Fix: move the query into the repository and expose it on OrderRepositoryPort.
   2. [extends-legacy] src/modules/reports/routes.ts:88 — new direct query (rule 2). ...
   ```

   Tags: `introduced` (new violation), `extends-legacy` (makes an existing one bigger), `pre-existing` (only in a full audit).

## Related skills

This skill decides only *where* code goes and *what it may import*. For tool mechanics use the other skills of this plugin: `fastify-best-practices`, `drizzle-orm-patterns`, `zod`, `postgresql-table-design`, `typescript-expert` and `security`.
