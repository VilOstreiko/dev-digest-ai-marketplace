# Worked examples

The module, its table and the layout are illustrative. Map them to the project first.

## 1. A new module end to end

Feature: a customer saves named shopping lists.

```
src/modules/shopping-lists/
  domain.ts        ring 1: the type and its rule
  ports.ts         ring 2: ShoppingListRepositoryPort
  service.ts       ring 2: use cases
  repository.ts    ring 3: Drizzle repository and mapper
  routes.ts        ring 4: Fastify plugin
```

`domain.ts`:

```ts
import { DomainError, NotFound } from '../../errors.js';

export type ShoppingList = Readonly<{
  id: string;
  customerId: string;
  name: string;
  productIds: readonly string[];
}>;

export class ShoppingListNotFound extends NotFound {
  constructor(id: string) {
    super('shopping_list_not_found', 'Shopping list not found', { id });
  }
}

export class EmptyShoppingList extends DomainError {
  constructor() {
    super('shopping_list_empty', 'A shopping list needs at least one product');
  }
}

export function assertHasProducts(productIds: readonly string[]): void {
  if (productIds.length === 0) throw new EmptyShoppingList();
}
```

`ports.ts`:

```ts
import type { ShoppingList } from './domain.js';

export interface ShoppingListRepositoryPort {
  findById(customerId: string, id: string): Promise<ShoppingList | undefined>;
  create(input: Omit<ShoppingList, 'id'>): Promise<ShoppingList>;
}
```

`service.ts`:

```ts
import { assertHasProducts, ShoppingListNotFound, type ShoppingList } from './domain.js';
import type { ShoppingListRepositoryPort } from './ports.js';

export class ShoppingListsService {
  constructor(private readonly lists: ShoppingListRepositoryPort) {}

  async get(customerId: string, id: string): Promise<ShoppingList> {
    const list = await this.lists.findById(customerId, id);
    if (!list) throw new ShoppingListNotFound(id);
    return list;
  }

  async create(input: Omit<ShoppingList, 'id'>): Promise<ShoppingList> {
    assertHasProducts(input.productIds);
    return this.lists.create(input);
  }
}
```

`repository.ts` is the only file that knows the table:

```ts
import { and, eq } from 'drizzle-orm';
import type { DbExecutor } from '../../db/client.js';
import { shoppingLists } from '../../db/schema.js';
import type { ShoppingList } from './domain.js';
import type { ShoppingListRepositoryPort } from './ports.js';

const toDomain = (row: typeof shoppingLists.$inferSelect): ShoppingList => ({
  id: row.id,
  customerId: row.customerId,
  name: row.name,
  productIds: row.productIds,
});

export class DrizzleShoppingListRepository implements ShoppingListRepositoryPort {
  constructor(private readonly db: DbExecutor) {}

  async findById(customerId: string, id: string): Promise<ShoppingList | undefined> {
    const [row] = await this.db
      .select()
      .from(shoppingLists)
      .where(and(eq(shoppingLists.customerId, customerId), eq(shoppingLists.id, id)));
    return row ? toDomain(row) : undefined;
  }

  async create(input: Omit<ShoppingList, 'id'>): Promise<ShoppingList> {
    const [row] = await this.db
      .insert(shoppingLists)
      .values({ ...input, productIds: [...input.productIds] })
      .returning();
    if (!row) throw new Error('insert returned no row');
    return toDomain(row);
  }
}
```

`routes.ts`:

```ts
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { ShoppingList } from './domain.js';
import type { ShoppingListsService } from './service.js';

const IdParams = z.object({ id: z.string().uuid() });
const CreateBody = z.object({ name: z.string().min(1), product_ids: z.array(z.string().uuid()) });

const toDto = (list: ShoppingList) => ({ id: list.id, name: list.name, product_ids: list.productIds });

export default async function shoppingListRoutes(
  base: FastifyInstance,
  { lists }: { lists: ShoppingListsService },
) {
  const app = base.withTypeProvider<ZodTypeProvider>();

  app.get('/shopping-lists/:id', { schema: { params: IdParams } }, async (req) =>
    toDto(await lists.get(req.user.customerId, req.params.id)),
  );

  app.post('/shopping-lists', { schema: { body: CreateBody } }, async (req, reply) => {
    const list = await lists.create({
      customerId: req.user.customerId,
      name: req.body.name,
      productIds: req.body.product_ids,
    });
    reply.status(201);
    return toDto(list);
  });
}
```

Composition root:

```ts
const lists = new ShoppingListsService(new DrizzleShoppingListRepository(db));
app.register(shoppingListRoutes, { lists });
```

Tests:

- service: `new ShoppingListsService(new InMemoryShoppingListRepository())`; asserts `EmptyShoppingList` and `ShoppingListNotFound`, no database;
- repository: a real database; asserts scoping by customer and the mapping;
- routes: `app.inject`; asserts 201, 404 and the validation error.

## 2. Moving a route query behind a use case

Before: `GET /account/overview` imports the ORM and selects the customer's orders itself, which breaks rule 2.

After:

- the `orders` module owns that table, so `orders/ports.ts` gains `listSummariesForCustomer(customerId): Promise<OrderSummary[]>`, implemented in `orders/repository.ts`;
- `account/service.ts` receives the port and composes the overview:

  ```ts
  export class AccountService {
    constructor(private readonly orders: OrderSummaryPort) {}

    async overview(customerId: string): Promise<AccountOverview> {
      return { customerId, orders: await this.orders.listSummariesForCustomer(customerId) };
    }
  }
  ```

- the route calls `account.overview(customerId)` and maps the result to the DTO. `account` imports only `orders/ports.ts`, never the repository.
