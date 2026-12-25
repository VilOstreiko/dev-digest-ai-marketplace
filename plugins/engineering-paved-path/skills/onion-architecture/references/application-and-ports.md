# Application ring: use cases and ports

## Use cases

A use case is one user intention: "place order", "cancel order", "export invoices". It loads domain objects through ports, applies domain rules, persists through ports and returns a domain value.

1. **Inject exactly what it needs.** Take ports, not a container:

   ```ts
   export class OrdersService {
     constructor(
       private readonly orders: OrderRepositoryPort,
       private readonly payments: PaymentGateway,
       private readonly tx: TransactionRunner<OrdersUnitOfWork>,
     ) {}
   }
   ```

   Passing the container turns it into a service locator: the dependency list is invisible, and tests have to fake the whole container or patch private fields.
2. **Never construct infrastructure.** `new DrizzleOrderRepository(db)` inside a service belongs in the [composition root](composition-root.md).
3. **No framework or storage types.** No request or reply objects, database clients or row types. Input is a plain typed object the route has already parsed; output is a domain type or a contract DTO.
4. **Identity and tenancy are arguments.** The route resolves the user or tenant and passes the ids in. The use case never reads the request.
5. **Thin and explicit.** Orchestration lives here; decisions live in the domain. If a use case grows `if` chains about business state, move them to a domain function.
6. One class per module with several methods is fine. Split it when a method's dependencies diverge strongly from its siblings. Plain functions with injected dependencies work as well as classes.

## Ports

A port is an interface owned by the ring that **uses** it, describing what it needs in its own terms.

| Port kind | Example location | Examples |
|---|---|---|
| Module persistence | `modules/<m>/ports.ts` | `OrderRepositoryPort` |
| External services used by several modules | `src/ports/` | `PaymentGateway`, `EmailSender`, `FileStorage` |
| Cross-cutting application needs | `src/ports/` | `TransactionRunner`, `Clock`, `IdGenerator` |
| A module's facade for other modules | `modules/<m>/ports.ts` | `CustomerDirectory` |

1. Name methods in domain language (`findOpenForCustomer`), not table language (`selectWhere`).
2. Signatures use domain types and primitives only. A port that mentions an ORM type is not a port.
3. Every port has an in-memory or mock implementation for tests.
4. Keep the interface in its own file, separate from the implementation.
5. A module that needs another module's data asks for a port or facade. It never imports the other module's repository.

## Sources

- Cockburn, Hexagonal Architecture: https://alistair.cockburn.us/hexagonal-architecture/
- Stemmler, Application layer use cases: https://khalilstemmler.com/articles/enterprise-typescript-nodejs/application-layer-use-cases/
- Graça, Explicit Architecture: https://herbertograca.com/2017/11/16/explicit-architecture-01-ddd-hexagonal-onion-clean-cqrs-how-i-put-it-all-together/
- Seemann, Layers, Onions, Ports, Adapters: https://blog.ploeh.dk/2013/12/03/layers-onions-ports-adapters-its-all-the-same/
