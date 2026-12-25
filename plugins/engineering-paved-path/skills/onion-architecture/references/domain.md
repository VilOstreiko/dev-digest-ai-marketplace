# Domain ring

The innermost ring: what the business *is*, independent of how it is stored or served.

## What belongs here

- **Entities**: things with identity and a lifecycle, such as an `Order` that moves `draft → placed → shipped | cancelled`.
- **Value objects**: immutable, compared by value, valid by construction, such as `Money`, `EmailAddress`, `Quantity`.
- **Pure rules**: functions that decide, such as "can this order be cancelled?" or a discount calculation.
- **Domain errors**: `OrderNotFound`, `OrderAlreadyShipped` (see [errors.md](errors.md)).

## Rules

1. No I/O, and no hidden `Date.now()` or `Math.random()`. Take `now: Date` or a `Clock` port from the use case, so rules stay deterministic.
2. Import only other domain code and shared contract types. Never the ORM, the web framework, an SDK or a schema that describes HTTP shapes. A parsing library inside a value object's own factory is fine.
3. Model with plain TypeScript: a `type` plus factory and validation functions, or small classes with private constructors. Prefer readonly fields and returning new values over mutation.
4. Put behaviour where the data is. A rule that inspects only an order's fields belongs next to the order type, not in the use case.
5. Do not invent depth that is not there. If an endpoint is CRUD with no rules, a DTO type plus a repository is enough. Add a domain type when the first real rule appears.

## File placement

- Small module: `modules/<m>/domain.ts`.
- Past about 200 lines or with several aggregates: `modules/<m>/domain/<aggregate>.ts`.
- When a mixed `helpers.ts` is split, rules go to the domain, row mappers to infrastructure and DTO mappers to delivery.

## Example

```ts
export type OrderLine = Readonly<{ productId: string; quantity: number; unitPriceCents: number }>;

export type Order = Readonly<{
  id: string;
  customerId: string;
  status: 'draft' | 'placed' | 'shipped' | 'cancelled';
  lines: readonly OrderLine[];
}>;

export function orderTotalCents(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.quantity * line.unitPriceCents, 0);
}

export function cancelOrder(order: Order): Order {
  if (order.status === 'shipped') throw new OrderAlreadyShipped(order.id);
  return { ...order, status: 'cancelled' };
}
```

The use case loads the order, calls `cancelOrder` and saves the result. The rule is tested without a database.

## Sources

- Palermo, Onion Architecture parts 1 and 4: https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/ · https://jeffreypalermo.com/2013/08/onion-architecture-part-4-after-four-years/
- Fowler, AnemicDomainModel: https://martinfowler.com/bliki/AnemicDomainModel.html
- Khorikov, Domain model purity vs completeness: https://enterprisecraftsmanship.com/posts/domain-model-purity-completeness/
