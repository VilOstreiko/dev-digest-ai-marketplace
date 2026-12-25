# Composition root

The one place that knows every ring. It decides which implementation backs each port and builds each object once. It can be a hand-written container, a set of factory functions or a DI library; the rules are the same.

## Rules

1. **All `new` of adapters, repositories, transaction runners and services happens here**, or in a factory the root calls.
2. **Every port with an external effect can be overridden**, so tests can swap it:

   ```ts
   export function createContainer(config: Config, overrides: Partial<Ports> = {}) {
     const db = createDb(config.databaseUrl);
     const payments = overrides.payments ?? new StripePaymentGateway(config.stripeKey);
     const orders = new OrdersService(new DrizzleOrderRepository(db), payments, createOrdersTx(db));
     return { orders };
   }
   ```

3. **Expose port and service types**, so consumers cannot reach for implementation-only methods.
4. **No business logic.** Choosing an adapter by configuration is wiring; deciding anything about an order is not.
5. **The container is not a dependency.** Services never import or accept it. Routes take services from it, never ports, adapters, repositories or the database client.
6. **Modules meet here.** When module B needs module A's data, the root passes A's port or facade into B.
7. **Keep it navigable.** When it grows past a screen per module, extract `modules/<m>/wiring.ts`. Wiring files are part of the root and may import infrastructure.

## Sources

- Seemann, Composition Root: https://blog.ploeh.dk/2011/07/28/CompositionRoot/
- Microsoft, Common web application architectures: https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures
- Palermo, Onion Architecture part 3: https://jeffreypalermo.com/2008/08/the-onion-architecture-part-3/
