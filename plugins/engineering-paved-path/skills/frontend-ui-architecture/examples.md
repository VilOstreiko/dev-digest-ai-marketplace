# Frontend UI Architecture — Examples

Good/bad pairs for the rules in [SKILL.md](SKILL.md). Source numbers refer to [README.md](README.md).

## 1. Project trees

### Feature folders (Bulletproof style, Vite / SPA) [9]

```
src/
├── app/                 routes, providers, router — composes features
├── components/          shared UI used by several features
├── config/              env and app config, read in one place
├── features/
│   └── orders/
│       ├── api/         fetch functions + query options for this domain
│       ├── components/
│       ├── hooks/
│       ├── domain/      pure business rules on Order / Invoice
│       ├── types/
│       └── utils/
├── hooks/               shared, domain-agnostic hooks
├── lib/                 configured third-party libs (api client, query client)
├── types/
└── utils/               generic pure functions
```

Dependency direction: `components|hooks|lib|utils|types` → `features/*` → `app`. Features never import each other.

### Next.js App Router with colocation [5]

```
src/app/shops/[shopId]/orders/[orderId]/
├── page.tsx                         thin: reads params, renders the view
└── _components/
    ├── OrderLines/
    │   ├── OrderLines.tsx
    │   ├── OrderLines.test.tsx
    │   ├── constants.ts
    │   ├── helpers.ts
    │   ├── styles.ts
    │   ├── index.ts                 export { OrderLines } from "./OrderLines";
    │   └── _components/
    │       └── CategoryFilter/      private child, used only by OrderLines
    └── PaymentBanner/
```

### Bad: grouped by file type at the top level, everything shared by default

```
src/
├── components/   140 files, route-specific and generic mixed together
├── constants.ts  900 lines, imported by every feature
├── helpers.ts    domain rules + string formatting + date math
├── hooks/        useOrderLinesState, useProductEditorTabs, useDebounce
└── utils/        formatOrderStatus, isOrderCancellable, clamp
```

Problems: deleting a feature touches every folder, `constants.ts` couples unrelated features, and the domain rules in `utils/` are invisible to anyone reading the feature [12][16].

## 2. Promote on the second consumer

Before: one route uses the badge, so it stays private.

```
app/products/_components/ProductCard/StockChip.tsx
```

After: the order page also needs it. Promote it to the closest common level, not to the UI kit:

```
components/stock-chip/StockChip.tsx
components/stock-chip/index.ts
```

Bad: importing across route folders.

```tsx
import { StockChip } from "../../products/_components/ProductCard/StockChip";
```

## 3. Component doing too much → layered

Bad: the view fetches, maps the DTO, holds a business threshold and renders.

```tsx
export function PaymentStatus({ paymentId }: { paymentId: string }) {
  const [payment, setPayment] = useState<PaymentDto | null>(null);
  const [retryable, setRetryable] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:3001/payments/${paymentId}`)
      .then((r) => r.json())
      .then((dto) => setPayment(dto));
  }, [paymentId]);

  useEffect(() => {
    if (payment) setRetryable(payment.status === "failed" && payment.attempts < 3);
  }, [payment]);

  if (!payment) return null;
  return <Badge>{payment.status.toUpperCase()}{retryable && " · retry"}</Badge>;
}
```

Good: the API layer knows the endpoint, the domain owns the rule and the threshold, the hook owns server state, and the view renders.

```ts
export function getPayment(id: string) {
  return apiFetch<PaymentDto>(`/payments/${id}`);
}
```

```ts
export function paymentQueryOptions(id: string) {
  return queryOptions({ queryKey: ["payments", id], queryFn: () => getPayment(id) });
}

export function usePayment(id: string) {
  return useQuery(paymentQueryOptions(id));
}
```

```ts
const MAX_PAYMENT_ATTEMPTS = 3;

export function canRetryPayment(payment: Pick<PaymentDto, "status" | "attempts">): boolean {
  return payment.status === "failed" && payment.attempts < MAX_PAYMENT_ATTEMPTS;
}
```

```tsx
export function PaymentStatus({ paymentId }: { paymentId: string }) {
  const { data: payment } = usePayment(paymentId);
  if (!payment) return null;
  return <Badge>{formatPaymentStatus(payment.status)}{canRetryPayment(payment) && " · retry"}</Badge>;
}
```

Why: the retry rule is unit-testable without React [24], the component knows no endpoint [22], the derived flag is computed rather than synced through an effect [3], and the query key carries every variable [26][27].

## 4. Constants: colocated vs not constants at all

Good: a static map used by one component.

```ts
export const CATEGORY_COLOR = {
  books: "#3b82f6",
  garden: "#10b981",
} as const satisfies Record<string, string>;
```

Bad: these do not belong in `constants.ts`.

```ts
export const EMPTY_STATE_TITLE = "No orders yet";
export const MAX_PAYMENT_ATTEMPTS = 3;
export const API_BASE = "http://localhost:3001";
export const PAYMENT_QUERY_KEY = ["payments"];
```

- `EMPTY_STATE_TITLE` is UI copy, so it goes in the i18n messages file.
- `MAX_PAYMENT_ATTEMPTS` is a business rule, so it goes inside `canRetryPayment` in the domain [24].
- `API_BASE` is config, so it is read once in the config / API client module [9].
- `PAYMENT_QUERY_KEY` belongs with the query options that use it [27].

## 5. Helper vs util vs lib

```ts
export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
```
Generic and portable, so it is a **util** (`utils/number.ts`).

```ts
export function orderLabel(order: Pick<OrderDto, "customerName" | "placedAt">) {
  return `${order.customerName} · ${formatRelative(order.placedAt)}`;
}
```
Knows app shapes but has no business rule, so it is a **helper** (`helpers.ts` next to its consumer).

```ts
export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });
```
A configured third-party instance, so it is **lib** (`lib/query-client.ts`).

```ts
export function useIsMobile() {
  return useSyncExternalStore(subscribe, () => window.innerWidth < 768, () => false);
}
```
Calls a hook, so it is a **hook**. It stays next to its single consumer until a second one appears [2].

## 6. Headless hook for reusable behavior [21]

```ts
export function useDisclosure(initial = false) {
  const [open, setOpen] = useState(initial);
  return {
    open,
    toggle: () => setOpen((o) => !o),
    close: () => setOpen(false),
    triggerProps: { "aria-expanded": open, onClick: () => setOpen((o) => !o) },
  };
}
```

```tsx
export function OrderAccordion({ order }: { order: Order }) {
  const { open, triggerProps } = useDisclosure();
  return (
    <section>
      <button {...triggerProps}>{order.customerName}</button>
      {open && <OrderDetails order={order} />}
    </section>
  );
}
```

## 7. Variant branching → lookup in the domain [20]

Bad: the same `if` chain repeated in three components.

```tsx
const color = status === "paid" ? "green" : status === "failed" ? "red" : "gray";
```

Good: one domain map, consumed everywhere.

```ts
export const PAYMENT_PRESENTATION = {
  paid: { tone: "success", icon: "Check" },
  failed: { tone: "danger", icon: "X" },
  pending: { tone: "neutral", icon: "Clock" },
} as const satisfies Record<PaymentState, { tone: Tone; icon: IconName }>;
```

## 8. Barrels

Bad: an aggregating barrel imported from inside its own folder.

```ts
export * from "./OrderCard";
export * from "./PriceTag";
export * from "./NoteCard";
```

```ts
import { PriceTag } from "./index";
```

Good: import siblings directly, and keep `index.ts` as a thin entry for outsiders only [18].

```ts
import { PriceTag } from "../PriceTag/PriceTag";
```

## 9. Lint-enforced boundaries [30][29][9]

```js
"import/no-restricted-paths": ["error", {
  zones: [
    { target: "./src/features/orders", from: "./src/features", except: ["./orders"] },
    { target: "./src/features/products", from: "./src/features", except: ["./products"] },
    { target: ["./src/components", "./src/hooks", "./src/lib", "./src/utils"], from: ["./src/features", "./src/app"] },
    { target: "./src/features", from: "./src/app" },
  ],
}],
"import/no-cycle": "error",
```

For Next.js `app/<route>/_components`, the equivalent zone forbids `app/<routeA>/**` from importing `app/<routeB>/_components/**`.
