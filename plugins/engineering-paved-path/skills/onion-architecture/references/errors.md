# Errors across rings

Default: **throw typed errors**. Domain and application say *what went wrong in business terms*; the delivery ring alone decides the HTTP status. If the project already returns `Result` values, follow the project; the ring rules stay the same.

```ts
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFound extends DomainError {}
export class Conflict extends DomainError {}

export class OrderNotFound extends NotFound {
  constructor(id: string) {
    super('order_not_found', 'Order not found', { id });
  }
}

export class OrderAlreadyShipped extends Conflict {
  constructor(id: string) {
    super('order_already_shipped', 'A shipped order cannot be cancelled', { id });
  }
}
```

## Rules

1. **Domain errors carry a stable `code` and details, no status.**
2. **One mapping table in the delivery ring**, by kind and not by every class: `NotFound → 404`, `Conflict → 409`, `Forbidden → 403`, `ExternalFailure → 502`. Map the base class too (`DomainError → 400`), so that a kind you have not mapped yet does not become a 500.
3. **Adapters translate SDK errors**, including database ones such as a unique violation. No `instanceof` on an SDK's error class outside its adapter.
4. **"Not found" is an error from the use case**, not an `undefined` that every route converts.
5. **Expected and unexpected differ.** Typed errors are for outcomes a caller can act on. Bugs throw a plain `Error` and become a 500 with a log line.
6. **Background work has no HTTP handler.** Catch at the job boundary and record the failure on the job. Never let an error escape a promise nobody awaits.

## Sources

- Fastify Errors: https://fastify.dev/docs/latest/Reference/Errors/
- Stemmler, Handling errors with a Result class (the alternative): https://khalilstemmler.com/articles/enterprise-typescript-nodejs/handling-errors-result-class/
- Sairyss/domain-driven-hexagon: https://github.com/Sairyss/domain-driven-hexagon
