# Transactions across repositories

The use case knows which writes must succeed together; a single repository does not. So the use case opens the transaction through a port, and repositories take whatever executor they are given.

## The pieces

Infrastructure, next to the database client:

```ts
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export type DbExecutor = Db | Tx;

export class DrizzleTransactionRunner<R> implements TransactionRunner<R> {
  constructor(
    private readonly db: Db,
    private readonly bind: (exec: DbExecutor) => R,
  ) {}

  run<T>(work: (repos: R) => Promise<T>): Promise<T> {
    return this.db.transaction((tx) => work(this.bind(tx)));
  }
}
```

Application, the generic port and the module's unit of work:

```ts
export interface TransactionRunner<R> {
  run<T>(work: (repos: R) => Promise<T>): Promise<T>;
}

export type OrdersUnitOfWork = {
  orders: OrderRepositoryPort;
  stock: StockRepositoryPort;
};
```

Composition root, the only place that knows both sides:

```ts
const ordersTx = new DrizzleTransactionRunner<OrdersUnitOfWork>(db, (exec) => ({
  orders: new DrizzleOrderRepository(exec),
  stock: new DrizzleStockRepository(exec),
}));
```

Use case:

```ts
cancel(customerId: string, id: string): Promise<Order> {
  return this.tx.run(async ({ orders, stock }) => {
    const current = await orders.findById(customerId, id);
    if (!current) throw new OrderNotFound(id);
    const cancelled = cancelOrder(current);
    await orders.save(cancelled);
    await stock.release(cancelled.lines);
    return cancelled;
  });
}
```

The use case never sees `tx`; it sees repositories bound to one transaction. Tests pass an in-memory `TransactionRunner` that calls `work` with fake repositories.

## Rules

1. Repositories never open a transaction themselves.
2. Keep the body to database work. A slow external call inside `run` holds a connection and starves the pool. Fetch external data first, then open the transaction.
3. Side effects that must happen after the commit (an event, a job, an email) run after `run` resolves. If losing one is not acceptable, use an outbox table.
4. Compose inside one `run` instead of nesting transactions across use cases.
5. Change the isolation level only with a written reason in the commit or pull request.

## Sources

- Drizzle Transactions: https://orm.drizzle.team/docs/transactions
- Fowler, Unit of Work: https://martinfowler.com/eaaCatalog/unitOfWork.html
- Sentry, Atomic repositories in Clean Architecture and TypeScript: https://blog.sentry.io/atomic-repositories-in-clean-architecture-and-typescript
