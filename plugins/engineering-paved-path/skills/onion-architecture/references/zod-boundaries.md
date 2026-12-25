# zod at the boundaries

"Parse, don't validate": turn untrusted data into precise types **once**, at the edge where it enters, and let the inner rings trust the types.

| Edge | Ring | Where to parse |
|---|---|---|
| HTTP params, query, body | Delivery | the route's schema |
| Vendor API, webhook and LLM payloads | Infrastructure | the adapter |
| `jsonb` columns | Infrastructure | the repository's mapper |
| Files and queue messages | Infrastructure | the adapter that reads them |
| Environment | Root | the config module, at startup |

## Rules

1. **Parse once.** After the edge, pass the parsed type. No `Schema.parse(...)` in use cases on data that already crossed a boundary; if a use case needs a stronger type, the edge should produce it.
2. **API contracts and table schemas are different things.** Never use one in place of the other.
3. **Value objects may use zod internally**, for example a branded `EmailAddress`. That is domain code using a parsing library, not HTTP leaking in.
4. **Parsing errors** surface through the shared error handler. Do not catch and rewrap them in each route.

## Sources

- King, Parse, don't validate: https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/
- Fastify Type Providers: https://fastify.dev/docs/latest/Reference/Type-Providers/
- Drizzle Zod: https://orm.drizzle.team/docs/zod
