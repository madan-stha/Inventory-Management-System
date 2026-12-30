# Rootstock: Inventory Management System

[![CI](https://github.com/madan-stha/Inventory-Management-System/actions/workflows/ci.yml/badge.svg)](https://github.com/madan-stha/Inventory-Management-System/actions/workflows/ci.yml)

A full-stack inventory dashboard for tracking products, stock levels, sales, purchases and expenses.

**[Try the live demo](https://inventorymanagementsys.vercel.app)**: click "Try the demo", no account needed. The free server sleeps when nobody visits, so the first page can take up to a minute.

- **Front end:** Next.js 16 (App Router), React 19, Redux Toolkit Query, MUI DataGrid, Recharts and Tailwind CSS, with dark mode
- **Back end:** Express, Prisma and PostgreSQL
- **Shared:** Zod schemas, so the server and the client form validate input with the same rules

## Features

| Page                  | What it shows                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**         | Revenue, sales, units, purchases and expenses for the last 7/30/90 days or 12 months, each compared with the previous period; popular products by units sold; stock value |
| **Inventory**         | Every product in a server-paginated, sortable data grid with SKU, category, supplier and stock status; filter by low stock or show archived products                      |
| **Products**          | Product cards with image, SKU, category and stock badge; search by name or SKU, filter by category or low stock; create products                                          |
| **Product detail**    | Edit, archive and restore; record sales, purchases and stock adjustments; full stock history (audit trail)                                                                |
| **Import and export** | Add up to 1,000 products from a CSV file, checked before anything is saved; download products, sales or purchases as CSV                                                  |
| **Purchase orders**   | Order from a supplier: draft, ordered, received or cancelled; receiving adds what arrived to the stock                                                                    |
| **Suppliers**         | Contact details, products with stock and what's on order, and past orders                                                                                                 |
| **Users**             | Admins only: add people, set their role and password, and deactivate accounts                                                                                             |
| **Expenses**          | Expenses by category, with category and date filters and a pie chart                                                                                                      |
| **Settings**          | Your account and password; theme, sidebar and products view, saved in the browser                                                                                         |

The API validates every request. When input is invalid it returns a `400` that lists the error for each field, and the create-product form shows those same messages under each input.

## Accounts and roles

Everything except the sign-in page needs an account. Each role can also do what the ones before it can:

| Role        | Can                                                                                                               |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| **Staff**   | View everything except users; record sales, purchases and stock adjustments; receive purchase orders              |
| **Manager** | Add, import, edit, archive and restore products; add and edit suppliers; create, place and cancel purchase orders |
| **Admin**   | Add and edit users, set roles and passwords, deactivate accounts                                                  |

The API checks the role on every request; the client only hides what a role can't use. The stock history shows who made each change.

- **First admin:** on start, while there is no admin who can sign in, the API creates one from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Changing them later doesn't change the account; use Settings for that.
- **Passwords** are stored as salted scrypt hashes. After 10 wrong attempts an email is locked for 15 minutes.
- **Sessions** last 7 days in an `HttpOnly`, `SameSite=Lax` cookie; the database holds only a hash of it. Signing out, deactivating an account or setting a new password ends them straight away.
- **One address:** the browser sends API requests to the client's own `/api`, which forwards them to the API, so the cookie is never a third-party one.
- The 29 sample users have no password, so they can't sign in until an admin sets one.

### Public demo

With `DEMO_MODE=true`, the sign-in page has a "Try the demo" button that lets visitors in without an account:

- **Shared account:** every visitor is the same manager, with no password. Managers can't see users or their email addresses.
- **Fresh data every day:** all products, sales and other business data are replaced with sample data ending today; accounts that can sign in are kept. This runs when the API starts or someone opens the demo, at most once a day (UTC), because a free server sleeps too much for a timer.
- **Limits:** visitors can't add image links, since everyone would see them, and together can make 600 changes an hour.
- Turning it off ends every visitor's session. Never turn it on with real data in the database.

## Project structure

This repository uses npm workspaces:

```
.
├── docker-compose.yml   Postgres + API + client
├── shared/   @inventory/shared: Zod schemas and types used by server and client
├── server/   Express + Prisma REST API
│   ├── prisma/          schema and migrations
│   └── src/
│       ├── controllers/ request handlers
│       ├── routes/      Express routers
│       ├── middleware/  validation and central error handling
│       ├── sampleData/  generates and loads two years of sample history
│       └── lib/         shared Prisma client, async handler, HttpError
└── client/   Next.js front end
    └── src/
        ├── app/         pages (App Router) and UI components
        └── state/       Redux store and RTK Query API slice
```

## Getting started

### Option A: Docker (quickest)

Requires [Docker](https://docs.docker.com/get-docker/). This starts Postgres, the API and the client, applies migrations, and loads the sample data on first run:

```bash
docker compose up --build
```

Open http://localhost:3000. The API is at http://localhost:8000. Data is kept in the `pgdata` volume between runs; `docker compose down -v` deletes it.

### Option B: Run locally

Requires Node.js 22 or 24 and a Postgres database.

**1. Install dependencies** from the repository root. This installs all three workspaces and builds `shared/`:

```bash
npm install
```

**2. Configure the database.** Copy the example env files:

```bash
cp server/.env.example server/.env && cp client/.env.example client/.env.local
```

Then point `DATABASE_URL` in `server/.env` at a database, either:

- a local Postgres: run `createdb inventory` and replace `USER` with your Postgres user, or
- Postgres in Docker: run `docker compose up -d db` and use the second `DATABASE_URL` in the file (port 5433).

**3. Create the tables and load the sample data:**

```bash
cd server && npx prisma migrate deploy && npm run seed
```

Run `npx prisma migrate deploy` again after pulling changes that add a migration.

**4. Start everything** (shared package watcher, API on :8000, client on :3000) from the root:

```bash
npm run dev
```

Then open http://localhost:3000 and sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env`.

## Code quality

- **ESLint 9** (single root `eslint.config.mjs`): Next.js and React rules for the client, typescript-eslint for the server and shared packages.
- **Prettier** formats everything; `eslint-config-prettier` keeps the two from conflicting.
- **Husky + lint-staged**: on every commit, staged files are linted (`eslint --fix`) and formatted.

- **GitHub Actions** runs lint, formatting, type checks, tests and builds on every pull request and on `main`.

## Tests

- **API tests** (Vitest and Supertest, in `server/test`) call the real API on a real Postgres database. They cover signing in, what each role may do, sales, purchases, adjustments, purchase orders, CSV files, the demo, archiving, product lists and the dashboard figures, including sales that arrive at the same moment.
- **Browser tests** (Playwright, in `e2e`): one creates a product, sells and restocks it, and checks the dashboard; another orders from a new supplier and receives it; another imports and exports products; another visits the demo; the last adds a staff member and checks what they can see.

```bash
npm test
```

```bash
npx playwright install chromium && npm run test:e2e
```

Both use a separate database that is **emptied on every run**: the one in `server/.env` with `_test` added to its name, created if it's missing. Set `TEST_DATABASE_URL` to use another; its name must also end in `_test`. Run them one after the other, not together.

## Deployment

The client runs on Vercel, the API on Render and the database on Neon.

1. **Neon:** create a project in the Frankfurt region and copy the **direct** connection string (turn connection pooling off).
2. **Render:** create a Blueprint from this repository. It reads [`render.yaml`](render.yaml) and asks for `DATABASE_URL` (paste the Neon string) and for the `ADMIN_EMAIL` and `ADMIN_PASSWORD` of the first admin. The first start creates the tables, the admin and the sample data. For a service that already exists, add the two `ADMIN_` variables under Environment.
3. **Vercel:** set `API_URL` to the Render address, without a slash at the end, and redeploy. It's fixed when the client is built, so changing it always needs a new deployment. (`NEXT_PUBLIC_API_BASE_URL`, its old name, still works.)

After that, Render and Vercel deploy every change to `main`; Render waits for CI to pass first.

## Environment variables

| File                | Variable         | Example                                                    | Purpose                                   |
| ------------------- | ---------------- | ---------------------------------------------------------- | ----------------------------------------- |
| `server/.env`       | `DATABASE_URL`   | `postgresql://USER@localhost:5432/inventory?schema=public` | Postgres connection string used by Prisma |
| `server/.env`       | `PORT`           | `8000`                                                     | API port (defaults to `3001` if unset)    |
| `server/.env`       | `ADMIN_EMAIL`    | `admin@example.com`                                        | The first admin's sign-in email           |
| `server/.env`       | `ADMIN_PASSWORD` | at least 8 characters                                      | The first admin's password                |
| `client/.env.local` | `API_URL`        | `http://localhost:8000`                                    | Where the client forwards API requests    |

## Scripts

| Command                                   | Where     | What it does                                                                    |
| ----------------------------------------- | --------- | ------------------------------------------------------------------------------- |
| `npm run dev`                             | root      | Starts the shared watcher, API and client together                              |
| `npm install`                             | root      | Installs every workspace and builds `shared/`                                   |
| `npm run build:shared`                    | root      | Rebuilds the shared schemas after you edit `shared/src`                         |
| `npm run lint` / `npm run lint:fix`       | root      | ESLint across client, server and shared                                         |
| `npm run format` / `npm run format:check` | root      | Prettier                                                                        |
| `npm run typecheck`                       | root      | Type-checks server and client                                                   |
| `npm test`                                | root      | API tests                                                                       |
| `npm run test:e2e`                        | root      | Builds the client and runs the browser test                                     |
| `npm run test:watch`                      | `server/` | API tests, rerun as you edit                                                    |
| `npm run dev`                             | `server/` | Builds, then runs the API with nodemon and ts-node                              |
| `npm run build` / `npm start`             | `server/` | Compiles to `dist/` / runs the compiled API                                     |
| `npm run seed`                            | `server/` | Clears the database and loads two years of generated sample history (see below) |
| `npm run dev`                             | `client/` | Next.js dev server                                                              |
| `npm run build` / `npm start`             | `client/` | Production build / serve it                                                     |

## API

Base URL: `http://localhost:8000`

| Method   | Path                                | Description                                                                                           |
| -------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GET`    | `/health`                           | Liveness check; also confirms the database is reachable                                               |
| `GET`    | `/dashboard`                        | Computed KPIs, charts and popular products (`range`: `7d`, `30d` (default), `90d`, `12m`)             |
| `GET`    | `/products`                         | List products: paginated, sortable, searchable by name or SKU, filterable (see below)                 |
| `POST`   | `/products`                         | Create a product                                                                                      |
| `GET`    | `/products/:productId`              | One product, with its supplier                                                                        |
| `PATCH`  | `/products/:productId`              | Edit name, SKU, price, category, supplier, reorder level, rating or image. Stock can't be edited here |
| `DELETE` | `/products/:productId`              | Archive (soft delete): hidden from lists, no new stock movements, history kept                        |
| `POST`   | `/products/:productId/restore`      | Restore an archived product                                                                           |
| `GET`    | `/products/categories`              | Categories in use                                                                                     |
| `POST`   | `/products/import`                  | Check or add up to 1,000 products (manager)                                                           |
| `GET`    | `/exports/products.csv`             | Active products, in the columns importing reads                                                       |
| `GET`    | `/exports/sales.csv`                | Sales from `from` to `to` (dates, UTC, at most 366 days)                                              |
| `GET`    | `/exports/purchases.csv`            | Purchases, with the same range                                                                        |
| `GET`    | `/suppliers`                        | Suppliers, with how many products they have and how many are low                                      |
| `POST`   | `/suppliers`                        | Add a supplier (manager)                                                                              |
| `GET`    | `/suppliers/:supplierId`            | One supplier, with its products, what's on order and the last cost                                    |
| `PUT`    | `/suppliers/:supplierId`            | Replace a supplier's `name`, `email` and `phone` (manager)                                            |
| `GET`    | `/purchase-orders`                  | Orders, newest first (`page`, `pageSize`, `status`, `supplierId`)                                     |
| `POST`   | `/purchase-orders`                  | Create a draft (manager)                                                                              |
| `GET`    | `/purchase-orders/on-order`         | Units on their way, by product id                                                                     |
| `GET`    | `/purchase-orders/:orderId`         | One order, with its products                                                                          |
| `PUT`    | `/purchase-orders/:orderId`         | Replace a draft (manager)                                                                             |
| `POST`   | `/purchase-orders/:orderId/place`   | Mark a draft as ordered (manager)                                                                     |
| `POST`   | `/purchase-orders/:orderId/cancel`  | Cancel a draft or placed order (manager)                                                              |
| `POST`   | `/purchase-orders/:orderId/receive` | Record what arrived                                                                                   |
| `GET`    | `/products/:productId/movements`    | Stock history, newest first (`page`, `pageSize`, `type`)                                              |
| `POST`   | `/sales`                            | Record a sale: stock goes down                                                                        |
| `POST`   | `/purchases`                        | Record a purchase: stock goes up                                                                      |
| `POST`   | `/stock-adjustments`                | Manual correction with a reason (count correction, return, damaged, lost, other)                      |
| `GET`    | `/users`                            | List users (admin)                                                                                    |
| `POST`   | `/users`                            | Add a user (admin)                                                                                    |
| `PATCH`  | `/users/:userId`                    | Edit a user: `name`, `email`, `role`, `isActive`, `password` (admin)                                  |
| `POST`   | `/auth/login`                       | Sign in with `email` and `password`; sets the session cookie                                          |
| `GET`    | `/auth/options`                     | Whether the demo is on                                                                                |
| `POST`   | `/auth/demo`                        | Open the demo without an account; `404` when it's off                                                 |
| `POST`   | `/auth/logout`                      | Sign out                                                                                              |
| `GET`    | `/auth/me`                          | The signed-in user                                                                                    |
| `POST`   | `/auth/password`                    | Change your own password (`currentPassword`, `newPassword`)                                           |
| `GET`    | `/expenses`                         | All expenses, newest first                                                                            |

### List products

```http
GET /products?search=phlox&page=1&pageSize=20&sortBy=price&sortOrder=desc
```

| Parameter   | Default  | Rules                                                                   |
| ----------- | -------- | ----------------------------------------------------------------------- |
| `search`    | none     | Case-insensitive match on the product name or SKU, up to 100 characters |
| `category`  | none     | Exact category, case-insensitive                                        |
| `status`    | `active` | `active`, `archived` or `all`                                           |
| `lowStock`  | none     | `true`: only products at or below their reorder level                   |
| `page`      | `1`      | 1 or more                                                               |
| `pageSize`  | `20`     | 1–100                                                                   |
| `sortBy`    | `name`   | `name`, `sku`, `price`, `rating` or `stockQuantity`                     |
| `sortOrder` | `asc`    | `asc` or `desc`                                                         |

```json
{ "items": [ ... ], "total": 35, "page": 1, "pageSize": 20, "totalPages": 2 }
```

Money values are stored as exact `DECIMAL(12,2)` in Postgres and returned as JSON numbers.

### Create a product

```http
POST /products
Content-Type: application/json

{
  "name": "Desert Marigold",
  "price": 24.99,
  "stockQuantity": 40,
  "sku": "PLT-0100",
  "category": "Wildflowers",
  "reorderLevel": 15,
  "imageUrl": "https://example.com/desert-marigold.jpg"
}
```

| Field           | Type    | Rules                                                                                  |
| --------------- | ------- | -------------------------------------------------------------------------------------- |
| `name`          | string  | Required, 1–200 characters, trimmed                                                    |
| `price`         | number  | 0 to 1,000,000                                                                         |
| `stockQuantity` | integer | Opening stock, 0 or more; recorded in the history as "Opening stock"                   |
| `sku`           | string  | Optional, unique, letters/numbers/`.`/`-`/`_`, stored upper-case; generated if omitted |
| `category`      | string  | Optional, up to 60 characters                                                          |
| `supplierId`    | string  | Optional; must be an existing supplier                                                 |
| `reorderLevel`  | integer | Default 10; at or below this the product counts as low stock                           |
| `imageUrl`      | string  | Optional http(s) URL                                                                   |
| `rating`        | number  | Optional, 0–5                                                                          |
| `productId`     | string  | Optional; the server generates a UUID if omitted                                       |

Returns `201` with the created product. After that, stock only changes through sales, purchases and adjustments, so every change is in the history. A duplicate SKU returns `409` with the error attached to the `sku` field.

### Import products

The client reads the CSV file and sends its cells as text; the server turns them into products, so the preview and the import can't disagree.

```http
POST /products/import
Content-Type: application/json

{ "dryRun": true, "rows": [{ "name": "Fern", "price": "$1,234.50", "stockQuantity": "12" }] }
```

- Each row can have `sku`, `name`, `category`, `supplier` (the name of an existing one), `price`, `stockQuantity`, `reorderLevel`, `rating` and `imageUrl`. The response lists the errors of every row.
- If any row has an error, nothing is added. Importing only adds products: a SKU that already exists is an error.
- Files can use commas, semicolons or tabs, and numbers like `1,234.50` or `1.234,50`. Three digits after a single comma or dot are read as thousands.
- In exported files, text that a spreadsheet would run as a formula starts with an apostrophe; importing removes it.

### Low stock

A product is low on stock when `stockQuantity <= reorderLevel`. The bell in the header lists those products (emptiest first), the dashboard counts them, and the Products and Inventory pages can filter to them.

### Stock movements

Every change to stock goes through `/sales`, `/purchases`, `/stock-adjustments` or receiving a purchase order, and is recorded in the `StockMovements` table (type, signed quantity, stock level afterwards, reason, note).

```http
POST /sales
Content-Type: application/json

{ "productId": "…", "quantity": 3, "unitPrice": 4.99, "note": "Walk-in customer" }
```

- `unitPrice` is optional and defaults to the product's current price. Purchases require `unitCost`.
- Adjustments take `quantityChange` (positive or negative) and a `reason`; `OTHER` requires a `note`.
- Each request runs in one database transaction: the stock update, the sale or purchase record and the movement record are written together or not at all.
- Stock can't go below zero. Decreases use a conditional update (`WHERE stockQuantity >= quantity`), so concurrent sales are serialised by Postgres row locks, and a `CHECK` constraint backs this up. Requests that would oversell get `409` with the available quantity.

### Purchase orders

An order goes from `DRAFT` to `ORDERED` to `RECEIVED`; a draft or placed order can also be `CANCELLED`. Only drafts can be edited, and an order only takes active products of its supplier. The app doesn't send orders to suppliers.

```http
POST /purchase-orders/:orderId/receive
Content-Type: application/json

{ "items": [{ "productId": "…", "quantity": 15 }] }
```

- List every product in the order, with `0` for those that didn't arrive. The order is then closed; what's missing goes in a new order.
- The new status, stock, purchases and history are written in one transaction. The status only changes if the order is still `ORDERED`, so an order can't be received twice.
- Quantities start at a suggestion that brings the stock, including what's already on order, to twice the reorder level.

### Dashboard

`GET /dashboard?range=30d` computes everything from the sales, purchases and expenses tables with SQL aggregations; nothing is pre-calculated.

- **Period:** from the start of the first day (or month, for `12m`) up to now. Every figure is compared with the equally long period just before it, so a half-finished day is never measured against a whole one. `changePercent` is `null` when the previous period was zero.
- **Charts:** one point per day (`7d`, `30d`), week (`90d`) or month (`12m`), with empty buckets filled in as zero (`generate_series`).
- **Popular products:** the top 10 by units sold in the period.

### Sample data

`npm run seed` replaces all products, sales and other business data, but keeps accounts that have a password. It takes the product catalogue and users from `src/sampleData`, adds five suppliers, SKUs, categories and reorder levels, then simulates two years of trading up to today (`src/sampleData/generate.ts`): weekday and weekend sales with a few best sellers, restocking purchases when stock runs low, and monthly salaries, office and professional costs. One supplier has missed its deliveries for the last two months, so a few products are low or out of stock, and still owes a purchase order; other orders are received or still a draft. Every history starts with an opening-stock entry and every sale and purchase has its stock movement, so product histories and stock levels agree. The random generator has a fixed seed, so the data has the same shape on every run; only the dates follow the current day.

### Errors

Every error response is JSON with a `message`, plus `details` when there is more to say:

```json
{
  "message": "Validation failed",
  "details": { "fieldErrors": { "price": ["Price must be 0 or more"] } }
}
```

| Status | When                                                                                     |
| ------ | ---------------------------------------------------------------------------------------- |
| `400`  | Invalid body or query string, or malformed JSON                                          |
| `401`  | Not signed in, or a wrong email or password                                              |
| `403`  | Your role doesn't allow it                                                               |
| `404`  | Unknown route, or the record doesn't exist                                               |
| `413`  | The request is too large                                                                 |
| `409`  | Not enough stock, or a record with that unique value (e.g. `productId`) already exists   |
| `429`  | Too many failed sign-ins for this email                                                  |
| `500`  | Unexpected server error (the details are logged on the server, never sent to the client) |

## Known limitations

- Suppliers can't be deleted.
- An order is received once; later deliveries need a new order.
- There is no "forgot password" email; an admin sets a new password instead.
- Failed sign-ins are counted in memory, so a restart clears the count, and someone who knows an email can keep that account locked.

These and the rest of the planned work are tracked in [ROADMAP.md](ROADMAP.md).

## License

[MIT](client/LICENSE)
