# Infrastructure ring: Drizzle repositories

The ORM is a *secondary* (driven) adapter. Its types and query builder stay inside the repository. The rules hold for Prisma, Kysely or TypeORM too.

## Shape of a repository

```ts
import { and, eq } from 'drizzle-orm';
import type { DbExecutor } from '../../db/client.js';
import { orders } from '../../db/schema.js';
import type { Order } from './domain.js';
import type { OrderRepositoryPort } from './ports.js';

type OrderRow = typeof orders.$inferSelect;

const toDomain = (row: OrderRow): Order => ({
  id: row.id,
  customerId: row.customerId,
  status: row.status,
  lines: OrderLines.parse(row.lines),
});

export class DrizzleOrderRepository implements OrderRepositoryPort {
  constructor(private readonly db: DbExecutor) {}

  async findById(customerId: string, id: string): Promise<Order | undefined> {
    const [row] = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.customerId, customerId), eq(orders.id, id)));
    return row ? toDomain(row) : undefined;
  }
}
```

## Rules

1. **Implements a port.** The class name says the technology (`DrizzleOrderRepository`); the port name does not.
2. **Returns domain types.** `$inferSelect` and `$inferInsert` types are private to ring 3. The mapper lives in the repository file or a sibling `mapper.ts`.
3. **Parses untrusted columns on the way out.** Parse `jsonb` in the mapper, so a drifted row fails at the boundary.
4. **Scopes by owner in SQL.** Every read and write of tenant data filters by the tenant or owner in the query, never in memory after fetching.
5. **One repository per aggregate, with domain-named methods.** Link tables an aggregate owns go through its repository.
6. **Accepts an executor.** Type the parameter as `DbExecutor` (`Db | Tx`), so a use case can run several repositories in one transaction ([transactions.md](transactions.md)).
7. **Makes no business decisions.** Ordering, pagination and upsert targets are fine. Whether an order may be cancelled is a domain rule.
8. **Schema, migrations and seeds stay in the database folder.** Change the schema and generate a migration; never edit one that has been applied.
9. **Schemas generated from tables** (`drizzle-zod`) may parse rows inside ring 3. Do not export them as HTTP contracts.
10. Raw SQL inside a repository is fine; it is still a repository.

## Read models

Some endpoints aggregate across aggregates, such as dashboards or lists with counts. Model them as a **query port** (`OrderListQuery`) whose implementation returns a read DTO directly. That keeps SQL out of routes without a round trip through entities.

## Sources

- Drizzle type inference: https://orm.drizzle.team/docs/goodies
- Drizzle Zod: https://orm.drizzle.team/docs/zod
- Fowler, Repository: https://martinfowler.com/eaaCatalog/repository.html
- Stemmler, Repository, DTO and Mapper: https://khalilstemmler.com/articles/typescript-domain-driven-design/repository-dto-mapper/
- Microsoft, Infrastructure persistence layer: https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design
