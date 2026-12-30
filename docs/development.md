# Development guide

[Running it locally](#running-it-locally) · [Accounts and roles](#accounts-and-roles) · [Tests](#tests) · [Deployment](#deployment) · [Environment variables](#environment-variables) · [Scripts](#scripts) · [Sample data](#sample-data)

## Running it locally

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

## Code quality

- **ESLint 9** (single root `eslint.config.mjs`): Next.js and React rules for the client, typescript-eslint for the server and shared packages.
- **Prettier** formats everything; `eslint-config-prettier` keeps the two from conflicting.
- **Husky + lint-staged**: on every commit, staged files are linted (`eslint --fix`) and formatted.

- **GitHub Actions** runs lint, formatting, type checks, tests and builds on every pull request and on `main`.

## Tests

- **API tests** (Vitest and Supertest, in `server/test`) call the real API on a real Postgres database. They cover signing in, what each role may do, sales, purchases, adjustments, purchase orders, CSV files, the demo, live updates, archiving, product lists and the dashboard figures, including sales that arrive at the same moment.
- **Browser tests** (Playwright, in `e2e`): one creates a product, sells and restocks it, and checks the dashboard; another orders from a new supplier and receives it; another imports and exports products; another visits the demo; two check that a sale shows up in a second browser, with and without a live connection; the last adds a staff member and checks what they can see.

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
2. **Render:** create a Blueprint from this repository. It reads [`render.yaml`](../render.yaml) and asks for `DATABASE_URL` (paste the Neon string) and for the `ADMIN_EMAIL` and `ADMIN_PASSWORD` of the first admin. The first start creates the tables, the admin and the sample data. For a service that already exists, add the two `ADMIN_` variables under Environment.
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

## Sample data

`npm run seed` replaces all products, sales and other business data, but keeps accounts that have a password. It takes the product catalogue and users from `src/sampleData`, adds five suppliers, SKUs, categories and reorder levels, then simulates two years of trading up to today (`src/sampleData/generate.ts`): weekday and weekend sales with a few best sellers, restocking purchases when stock runs low, and monthly salaries, office and professional costs. One supplier has missed its deliveries for the last two months, so a few products are low or out of stock, and still owes a purchase order; other orders are received or still a draft. Every history starts with an opening-stock entry and every sale and purchase has its stock movement, so product histories and stock levels agree. The random generator has a fixed seed, so the data has the same shape on every run; only the dates follow the current day.
