# Infrastructure ring: SDK adapters

An adapter implements a port with one technology, for example `src/adapters/payments/stripe.ts` implements `PaymentGateway`.

## Rules

1. **One adapter, one technology.** Only files under the adapters folder import that SDK. A use case that needs it gets a port.
2. **Declare `implements`**, so TypeScript catches drift, and update the mock in the same change.
3. **Translate at the edge.** Map SDK responses to port types; never return the SDK's own object. Map SDK errors to a typed error inside the adapter. Parse HTTP, webhook and LLM payloads here ([zod-boundaries.md](zod-boundaries.md)).
4. **Resilience lives here.** Retries, timeouts and rate limits wrap SDK calls inside the adapter, not inside use cases.
5. **Adapters point inward only.** An adapter may import ports, domain types and shared platform helpers. It never imports a feature module; move a shared constant to the port file or pass it in.
6. **Secrets and configuration are passed in** by the composition root. An adapter does not read `process.env` or a secrets file itself.
7. **Filesystem and processes are infrastructure.** `node:fs` and `node:child_process` calls belong in an adapter.

## Adding an external integration

1. Declare the port in the words of the use case that needs it.
2. Write the adapter that implements it.
3. Add a mock or in-memory version for tests.
4. Build it in the composition root, with an override for tests.
5. Inject the port into the use case.

## Sources

- Cockburn, Hexagonal Architecture: https://alistair.cockburn.us/hexagonal-architecture/
- Graça, Explicit Architecture: https://herbertograca.com/2017/11/16/explicit-architecture-01-ddd-hexagonal-onion-clean-cqrs-how-i-put-it-all-together/
- Sairyss/domain-driven-hexagon: https://github.com/Sairyss/domain-driven-hexagon
