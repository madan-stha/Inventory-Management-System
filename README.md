# Rootstock

[![CI](https://github.com/madan-stha/Inventory-Management-System/actions/workflows/ci.yml/badge.svg)](https://github.com/madan-stha/Inventory-Management-System/actions/workflows/ci.yml)

Inventory management for a plant shop: products, stock, sales, suppliers and purchase orders, with a history that explains every change in stock.

### [Try the live demo →](https://inventorymanagementsys.vercel.app)

Click **Try the demo**; no account needed. The free server sleeps when nobody visits, so the first page can take up to a minute.

![The dashboard: revenue, sales and stock value, a chart of sales and purchases, and products to reorder](docs/images/dashboard.png)

## What it does

- **Stock you can trust.** Sales, purchases, deliveries and corrections are the only ways to change stock, and each one is in the product's history with who made it.
- **Live updates.** When someone records a sale, the stock changes in every other open browser within a second or two.
- **Purchase orders.** Draft an order from suggested quantities, place it, and record what really arrived.
- **Dashboard.** Revenue, sales, costs and best sellers for 7 days to 12 months, compared with the period before.
- **CSV import and export.** Every row is checked before anything is saved, and problems are listed by spreadsheet row.
- **Roles.** Staff, managers and admins; the API checks the role on every request.
- **Works on a phone,** in light and dark mode.

| A product and its stock history                                             | Receiving a delivery                                                                   |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| ![Product page with stock level chart and history](docs/images/product.png) | ![Dialog for entering how much of each product arrived](docs/images/receive-order.png) |
| **Checking a CSV file before importing**                                    | **Dark mode**                                                                          |
| ![Import page listing the rows that have problems](docs/images/import.png)  | ![The dashboard in dark mode](docs/images/dashboard-dark.png)                          |

<p align="center">
  <img src="docs/images/phone-dashboard.png" alt="The dashboard on a phone" width="260">
  &nbsp;&nbsp;
  <img src="docs/images/phone-products.png" alt="The products page on a phone" width="260">
</p>

## How it's built

```mermaid
flowchart LR
  browser([Browser]) -->|pages and /api| client["Next.js client<br/>(Vercel)"]
  client -->|forwards /api| api["Express API<br/>(Render)"]
  api -->|Prisma| db[("PostgreSQL<br/>(Neon)")]
  shared["Shared Zod schemas<br/>and types"] -.-> client
  shared -.-> api
```

| Part                     | Built with                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| **Client**               | Next.js 16 (App Router), React 19, TypeScript, Redux Toolkit Query, Tailwind CSS, MUI DataGrid, Recharts |
| **API**                  | Node.js, Express, TypeScript, Prisma, PostgreSQL                                                         |
| **Shared**               | Zod schemas and types, used by both sides                                                                |
| **Testing and delivery** | Vitest, Supertest, Playwright, GitHub Actions, Docker                                                    |

## Problems worth a look

**Two people sell the last item at the same moment.** Checking the stock and then lowering it leaves a gap where both sales succeed. Here, one conditional update does both, so Postgres makes the second sale wait and then refuses it. The sale, the new stock level and the history entry are written in one transaction, and a database constraint keeps stock from going below zero. → [`stockService.ts`](server/src/services/stockService.ts)

**A delivery is recorded twice.** Receiving an order only works while it's still marked as ordered. That check and the status change are a single update, so a double click can't add the stock twice. → [`purchaseOrderService.ts`](server/src/services/purchaseOrderService.ts)

**The preview says one thing and the import does another.** The same server code checks the rows for both. If one row has a problem, nothing is added, so a corrected file can simply be sent again. Exported text that a spreadsheet would run as a formula is made harmless. → [`importService.ts`](server/src/services/importService.ts), [`csv.ts`](server/src/lib/csv.ts)

**The session cookie must work across two hosts.** The client and API live on different domains, and browsers restrict third-party cookies. So the browser only talks to the client, which forwards `/api` to the API. The cookie can't be read by scripts, and the database only stores a hash of it. → [`next.config.mjs`](client/next.config.mjs), [`authService.ts`](server/src/services/authService.ts)

**A sale in one browser shows up in the others.** The API sends open pages a small "something changed" event, and each page asks again for what it shows, so there's only one place that decides who may see what. A page that was reconnecting catches up on what it missed, and where events can't get through, pages check every 15 seconds. → [`liveUpdates.ts`](server/src/lib/liveUpdates.ts), [`useLiveUpdates.ts`](client/src/lib/useLiveUpdates.ts)

**A public demo that anyone can change.** Fresh sample data is loaded once a day. The free server sleeps too much for a nightly timer, so the first visitor of the day triggers it, and a unique row per day keeps two visitors from doing so at once. → [`demoService.ts`](server/src/services/demoService.ts)

## Data model

```mermaid
erDiagram
  Suppliers |o--o{ Products : supplies
  Suppliers ||--o{ PurchaseOrders : receives
  PurchaseOrders ||--|{ PurchaseOrderItems : lists
  Products ||--o{ PurchaseOrderItems : "ordered as"
  PurchaseOrders |o--o{ Purchases : "delivered as"
  Products ||--o{ Sales : "sold in"
  Products ||--o{ Purchases : "bought in"
  Products ||--o{ StockMovements : "changes in"
  Sales |o--o| StockMovements : "recorded as"
  Purchases |o--o| StockMovements : "recorded as"
  Users |o--o{ StockMovements : makes
  Users |o--o{ PurchaseOrders : creates
```

Every sale and purchase has a matching stock movement, so a product's history always adds up to its stock.

## Tests

- **API tests** run against a real Postgres database, including sales, sign-ins and resets that arrive at the same moment.
- **Browser tests** click through the main tasks: selling and restocking, ordering and receiving, importing a file, adding a staff member, opening the demo and watching a sale arrive in a second browser.
- **Every pull request** runs both, plus linting, type checks and a build of the server's Docker image. The API is only deployed after they pass.

## Run it yourself

With [Docker](https://docs.docker.com/get-docker/):

```bash
docker compose up --build
```

Then open http://localhost:3000 and sign in as `admin@example.com` with the password `rootstock-local`.

- [Development guide](docs/development.md): running without Docker, tests, deployment and settings
- [API reference](docs/api.md)

## Limits, and what's next

- Suppliers can't be deleted, and an order is received once: later deliveries need a new order.
- There is no "forgot password" email; an admin sets a new password instead.
- Live updates and the count of failed sign-ins are kept in memory, so the API has to run as a single server.
- A restart clears the count of failed sign-ins, and someone who knows an email can keep that account locked.

Next: search across products, suppliers and orders, and reorder suggestions based on past sales.

## License

[MIT](client/LICENSE)
