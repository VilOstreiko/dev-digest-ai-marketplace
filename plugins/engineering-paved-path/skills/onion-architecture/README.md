# onion-architecture

Keeps a TypeScript backend in Onion Architecture: ports and adapters, with dependencies that point inward only. Use it to decide which ring new code goes in, what it may import, and to review a backend diff.

The skill describes roles, not folders. It maps the project's own layout to the rings first, and the project's conventions win.

## Contents

| File | Purpose |
|---|---|
| [SKILL.md](SKILL.md) | rings, placement questions, hard rules, writing and review workflows |
| [references/domain.md](references/domain.md) | entities, value objects, pure rules |
| [references/application-and-ports.md](references/application-and-ports.md) | use cases, port interfaces, constructor injection |
| [references/fastify-delivery.md](references/fastify-delivery.md) | routes and plugins as the delivery adapter |
| [references/drizzle-persistence.md](references/drizzle-persistence.md) | repositories, mappers, row types |
| [references/transactions.md](references/transactions.md) | the `TransactionRunner` port and executors |
| [references/adapters.md](references/adapters.md) | SDK adapters |
| [references/zod-boundaries.md](references/zod-boundaries.md) | where untrusted data is parsed |
| [references/errors.md](references/errors.md) | typed domain errors, one HTTP mapping |
| [references/composition-root.md](references/composition-root.md) | wiring rules |
| [references/testing.md](references/testing.md) | which test type for each ring |
| [references/enforcement.md](references/enforcement.md) | import rules for dependency-cruiser |
| [references/examples.md](references/examples.md) | a new module end to end; moving a route query behind a use case |

## Decisions behind the rules

1. Code is sliced by feature first, then by ring inside each feature. This keeps related files together.
2. Expected failures are thrown as typed errors and mapped to HTTP statuses in one place.
3. The use case owns the transaction through a port, and repositories accept an executor.
4. Existing violations are fixed when a task touches them, without an up-front refactor.

## Sources

### Onion Architecture and its relatives

- Jeffrey Palermo, *The Onion Architecture: part 1*: https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/ — code may depend only on layers closer to the centre; interfaces sit in the core and implementations at the edge.
- Jeffrey Palermo, *part 2*: https://jeffreypalermo.com/2008/07/the-onion-architecture-part-2/ — the layers and the dependency path between them.
- Jeffrey Palermo, *part 3*: https://jeffreypalermo.com/2008/08/the-onion-architecture-part-3/ — a worked example in which dependencies are wired at startup.
- Jeffrey Palermo, *part 4: After Four Years*: https://jeffreypalermo.com/2013/08/onion-architecture-part-4-after-four-years/ — the core tenets; the core compiles and runs without any infrastructure.
- Alistair Cockburn, *Hexagonal Architecture*: https://alistair.cockburn.us/hexagonal-architecture/ — ports, primary and secondary adapters, and testing every port with a fake.
- Robert C. Martin, *The Clean Architecture*: https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html — the Dependency Rule; data crosses boundaries as simple structures.
- Herberto Graça, *Explicit Architecture*: https://herbertograca.com/2017/11/16/explicit-architecture-01-ddd-hexagonal-onion-clean-cqrs-how-i-put-it-all-together/ — combines DDD, hexagonal, onion and clean; components are sliced by feature.
- Mark Seemann, *Layers, Onions, Ports, Adapters: it's all the same*: https://blog.ploeh.dk/2013/12/03/layers-onions-ports-adapters-its-all-the-same/ — onion is layering with dependency inversion applied.
- Mark Seemann, *Composition Root*: https://blog.ploeh.dk/2011/07/28/CompositionRoot/ — wire the object graph in one place, close to the entry point.
- Microsoft, *Common web application architectures*: https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures — Application Core with Infrastructure implementing its interfaces.
- Microsoft, *DDD-oriented microservice*: https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/ddd-oriented-microservice — a domain layer that ignores persistence and a thin application layer.
- Microsoft, *Infrastructure persistence layer design*: https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design — one repository per aggregate, plus a unit of work.
- Martin Fowler, *PresentationDomainDataLayering*: https://martinfowler.com/bliki/PresentationDomainDataLayering.html — layer inside each feature module.
- Martin Fowler, *Repository*: https://martinfowler.com/eaaCatalog/repository.html — a repository behaves like a collection of domain objects.
- Martin Fowler, *Unit of Work*: https://martinfowler.com/eaaCatalog/unitOfWork.html — changes are committed together.

### TypeScript and Node practice

- Khalil Stemmler, *Repository, DTO and Mapper*: https://khalilstemmler.com/articles/typescript-domain-driven-design/repository-dto-mapper/ — ORM rows never leave the mapper.
- Khalil Stemmler, *Application layer use cases*: https://khalilstemmler.com/articles/enterprise-typescript-nodejs/application-layer-use-cases/ — use cases with dependencies injected through the constructor.
- Khalil Stemmler, *Handling errors with a Result class*: https://khalilstemmler.com/articles/enterprise-typescript-nodejs/handling-errors-result-class/ — the alternative to thrown errors.
- Sairyss, *domain-driven-hexagon*: https://github.com/Sairyss/domain-driven-hexagon — a full TypeScript reference covering ports, mappers, errors and boundary enforcement.
- jbuget, *nodejs-clean-architecture-app*: https://github.com/jbuget/nodejs-clean-architecture-app — a small clean-architecture app in Node.
- marcoturi, *fastify-boilerplate*: https://github.com/marcoturi/fastify-boilerplate — Fastify with repository ports, checked by dependency-cruiser in CI.
- Sentry, *Atomic repositories in Clean Architecture and TypeScript*: https://blog.sentry.io/atomic-repositories-in-clean-architecture-and-typescript — transactions across repositories with Drizzle.

### Tools in this stack

- Fastify, *Encapsulation*: https://fastify.dev/docs/latest/Reference/Encapsulation/
- Fastify, *Plugins*: https://fastify.dev/docs/latest/Reference/Plugins/
- Fastify, *Decorators*: https://fastify.dev/docs/latest/Reference/Decorators/
- Fastify, *Type Providers*: https://fastify.dev/docs/latest/Reference/Type-Providers/
- turkerdev, *fastify-type-provider-zod*: https://github.com/turkerdev/fastify-type-provider-zod
- Fastify, *Testing* (`inject`): https://fastify.dev/docs/latest/Guides/Testing/
- Fastify, *Errors*: https://fastify.dev/docs/latest/Reference/Errors/
- Drizzle, *Transactions*: https://orm.drizzle.team/docs/transactions
- Drizzle, *Goodies* (`$inferSelect` / `$inferInsert`): https://orm.drizzle.team/docs/goodies
- Drizzle, *drizzle-zod*: https://orm.drizzle.team/docs/zod
- Alexis King, *Parse, don't validate*: https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/
- dependency-cruiser, *rules reference*: https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md
- dependency-cruiser, *rules tutorial*: https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-tutorial.md
- javierbrea, *eslint-plugin-boundaries*: https://github.com/javierbrea/eslint-plugin-boundaries
- Testcontainers, *PostgreSQL module*: https://node.testcontainers.org/modules/postgresql/

### Pitfalls and criticism

- Martin Fowler, *AnemicDomainModel*: https://martinfowler.com/bliki/AnemicDomainModel.html — entities that only hold data, with all logic in services.
- Vladimir Khorikov, *Domain model purity vs completeness*: https://enterprisecraftsmanship.com/posts/domain-model-purity-completeness/ — the trade-off between purity, completeness and performance.
- Jimmy Bogard, *Vertical Slice Architecture*: https://www.jimmybogard.com/vertical-slice-architecture/ — the case against needless layers.
- James Hickey, *Clean Architecture disadvantages*: https://www.jamesmichaelhickey.com/clean-architecture/ — the cost of ceremony.
