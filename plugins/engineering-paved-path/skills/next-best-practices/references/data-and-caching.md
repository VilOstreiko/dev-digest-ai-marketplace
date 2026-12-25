# Data and caching

## Which model applies

Check `next.config.*`:

- **`cacheComponents: true`** (Next.js 16): everything is dynamic until you cache it with `'use cache'`. Next.js prerenders a static shell and streams the rest.
- **Not set**: the earlier model, with `fetch` options and route segment config such as `revalidate` and `dynamic`.

Do not mix them. When an app turns `cacheComponents` on, follow the official migration guide.

## With Cache Components

```tsx
import { cacheLife, cacheTag } from 'next/cache';

export async function getProduct(id: string) {
  'use cache';
  cacheLife('hours');
  cacheTag('products', `product-${id}`);
  return db.product.findUnique({ where: { id } });
}
```

- A cached function or component must be `async`. Its arguments and return value must be serializable: no class instances, no functions.
- The arguments and the variables it closes over form the cache key. Pass few and small ones.
- Do not read `cookies()` or `headers()` inside. Read them outside and pass the value in; that value becomes part of the key.
- Never cache one user's data under a key that does not contain the user.
- `cacheComponents` needs the Node.js runtime. Remove `runtime` exports from the routes.
- Routes you navigate away from can stay mounted but hidden, so component state survives. Reset dialogs and forms explicitly when that is wrong.

## Without Cache Components

```ts
await fetch(url, { cache: 'force-cache', next: { revalidate: 3600, tags: ['products'] } });
```

Since Next.js 15, `fetch` is not cached unless you ask for it. Use React's `cache()` to share one database read between components in the same request.

## Invalidation

| Situation | Call |
|---|---|
| A Server Action, and the user must see their own change now | `updateTag(tag)` (16) |
| A short delay is fine, or the change comes from a webhook | `revalidateTag(tag, 'max')` (16), `revalidateTag(tag)` (15) |
| A webhook, and stale data must never be served again | `revalidateTag(tag, { expire: 0 })` (16) |
| One page, whatever its tags are | `revalidatePath(path)` |
| Uncached data on the current page changed | `refresh()` in a Server Action (16) |

`updateTag` works only in Server Actions. None of these can be called while rendering.

## Server Action example

```ts
'use server';

import { updateTag } from 'next/cache';
import { z } from 'zod';

const Input = z.object({ id: z.string().uuid(), name: z.string().min(1).max(120) });

export async function renameProduct(_previous: unknown, formData: FormData) {
  const parsed = Input.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: 'Check the name' };

  const user = await requireUser();
  await assertCanEditProduct(user, parsed.data.id);

  await products.rename(parsed.data.id, parsed.data.name);
  updateTag(`product-${parsed.data.id}`);
  return { error: null };
}
```

## Server Action or route handler?

| Need | Use |
|---|---|
| A form or button in this app changes data | Server Action |
| A webhook, a public API or another client calls it | Route handler |
| A Server Component reads data | Neither: call the data function |

## Data access layer

Keep database access and `process.env` secrets in server-only modules that check authorization and return small DTOs. Pages, actions and route handlers call them, so the check lives in one place.

## Sources

- https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents
- https://nextjs.org/docs/app/api-reference/directives/use-cache
- https://nextjs.org/docs/app/api-reference/functions/revalidateTag
- https://nextjs.org/docs/app/api-reference/functions/updateTag
- https://nextjs.org/docs/app/guides/data-security
