# Delivery ring: Fastify

The web framework is a *primary* adapter: it drives the application. It knows HTTP; the use cases must not. The rules hold for Express, Hono or NestJS controllers too.

## A handler does three things

1. **Parse** params, query and body through the route's schema, and resolve the user or tenant.
2. **Call one use case** with plain typed arguments.
3. **Map** the result to the response DTO and success status. For "not there" the use case throws a domain error, and the error handler picks the status.

```ts
export default async function orderRoutes(base: FastifyInstance, opts: { orders: OrdersService }) {
  const app = base.withTypeProvider<ZodTypeProvider>();

  app.get('/orders/:id', { schema: { params: IdParams } }, async (req) =>
    toOrderDto(await opts.orders.get(req.user.customerId, req.params.id)),
  );
}
```

## Rules

1. **No persistence in routes**: no database client, schema, query operators or repository import.
2. **No adapter or port calls in routes**, not by import and not through a container. Even "is the payment key configured?" goes through a thin use case, so the capability is testable without HTTP and reusable from jobs.
3. **Validate with the route `schema`**, not with a manual parse in the handler. Response schemas are a delivery concern too.
4. **Request schemas are delivery DTOs.** Define them in the routes file or a contract package. Never derive them from database tables, or the table becomes the API.
5. **Map DTO ↔ domain at the edge**, so the use case never sees the wire format.
6. **Receive services, do not build them.** Pass them as plugin options or typed decorators. If a route gets only its services, it has no adapter to misuse.
7. **Keep plugins encapsulated.** Use `fastify-plugin` only for app-wide decorators, and never decorate the app with the database client as a shortcut.
8. **Error statuses live in one place**, `setErrorHandler`. `reply.status(201)` for a created resource is fine; a hand-built 404 is not ([errors.md](errors.md)).
9. **Streaming is delivery.** The route subscribes to a port and forwards; the use case publishes domain events, not SSE frames.

## Sources

- Fastify Encapsulation: https://fastify.dev/docs/latest/Reference/Encapsulation/
- Fastify Plugins: https://fastify.dev/docs/latest/Reference/Plugins/
- Fastify Decorators: https://fastify.dev/docs/latest/Reference/Decorators/
- Fastify Type Providers: https://fastify.dev/docs/latest/Reference/Type-Providers/
- fastify-type-provider-zod: https://github.com/turkerdev/fastify-type-provider-zod
- marcoturi/fastify-boilerplate: https://github.com/marcoturi/fastify-boilerplate
