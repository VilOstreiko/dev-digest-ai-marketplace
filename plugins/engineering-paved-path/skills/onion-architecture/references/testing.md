# Testing each ring

Each ring is tested at its own level. Only ring 3 needs a real database.

| Ring | Test type | Uses |
|---|---|---|
| Domain | pure unit | plain values, no mocks |
| Application | unit with fakes | in-memory repository ports, mock adapters, a fake `TransactionRunner` |
| Delivery | HTTP in process (`app.inject` in Fastify) | the app built with overrides |
| Repository | integration | a real database, for example Testcontainers |
| SDK adapter | contract test against the port | recorded payloads, no live network |

Use the project's own file names, runner and split between unit and integration tests.

## Rules

1. **Use cases are tested without a database.** If you cannot, the use case depends on infrastructure: fix the dependency.
2. **No patching of private fields.** Constructor injection makes `new OrdersService(fakeOrders, fakePayments, fakeTx)` possible. Needing more is a symptom of a service that builds its own dependencies.
3. **In-memory fakes implement the port**, so a port change breaks the fake at compile time.
4. **Repository tests use the real database engine.** Mapper bugs, tenancy filters and JSON parsing only show up there.
5. **Routes are tested over HTTP**, asserting status codes and bodies. This is where the error mapping is verified.

## Sources

- Fastify Testing: https://fastify.dev/docs/latest/Guides/Testing/
- Testcontainers PostgreSQL: https://node.testcontainers.org/modules/postgresql/
- Cockburn, Hexagonal Architecture: https://alistair.cockburn.us/hexagonal-architecture/
