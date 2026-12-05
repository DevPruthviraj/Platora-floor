# Platora Floor

Portal 3 of the Platora restaurant platform: **guest ordering at the table** plus the **kitchen, service and floor-manager console**.

| Portal | Who | Status |
|---|---|---|
| Platora Command | Platform super admin | later |
| Platora Studio | Restaurant owner / admin | later |
| **Platora Floor** | Guests · Kitchen · Waiters · Manager | **this repo** |

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

Open `/` (demo launcher) → click a table QR to order as a guest, and sign in as staff in another window.

| Role | Staff ID | PIN | Home |
|---|---|---|---|
| Kitchen | K101 / K102 | 1111 / 1112 | `/staff/kitchen` |
| Waiter | W201 / W202 | 2222 / 2223 | `/staff/waiter` |
| Manager | M301 | 3333 | `/staff/manager` (+ Kitchen + Service) |

Tip: each browser **tab** is a separate guest, so open the same table in two tabs to try shared ordering and split bills.

## Routes

- `/t/{qrToken}` – guest: welcome (name required) → menu → cart (just me / table cart) → `/orders` live tracking → `/bill` request bill, split (full / equal / by items / custom) and pay by UPI QR → receipt + feedback
- `/staff/login` – PIN pad
- `/staff/kitchen` – KDS: New → Cooking → Ready lanes, ETA, delay, reject with reason, chime on new tickets
- `/staff/waiter` – Tasks (ready to serve, guest requests, open bills) and colour-coded table map
- `/staff/manager` – KPIs, kitchen pipeline, team (accepted / cooking / ready / served per person), all orders with filters, all tables with their orders, needs-attention list, live activity

## Architecture

- Next.js 16 (App Router, Cache Components) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Motion · TanStack Query
- `src/app/api/**` – route handlers = the API contract the real backend (NestJS) will implement
- `src/lib/server/*` – **temporary in-memory backend** (store, business rules, auth). Replace with the real service; UI stays unchanged
- `src/lib/types.ts` – shared domain types (money is integer paise)
- `src/features/guest|staff/*` – screens; `src/components/*` – UI kit + brand
- Live updates use polling (2.5–3 s); swap for Socket.IO when the backend exists

## White-label

Restaurant name, logo, colours, address, GSTIN and taxes live in `src/config/tenant.ts` (fixed for now).
The UI only ever reads the brand from the API and applies validated colour tokens via `<BrandTheme>`, so making it per-tenant later is a server-only change.

## Security built in

- Opaque table QR tokens; every guest call checks QR token + guest token belong to the same table
- Server-side pricing, availability, quantity and customisation validation; idempotency keys on order submit
- Optimistic version check on the shared cart
- Staff: scrypt-hashed PINs, HMAC-signed httpOnly SameSite=strict cookie, 5-attempt lockout, RBAC on every endpoint
- Payments: bill amount computed on server, payment only settles from a (simulated) verified webhook, replay-safe, table closes only when paid **and** everything is served
- Rate limiting on public endpoints, security headers, no stack traces in API errors

## Environment

See `.env.example`. For production set `PLATORA_SESSION_SECRET`, `PLATORA_DEMO=off`, `PLATORA_SANDBOX_PAYMENTS=off`.
