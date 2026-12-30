# API reference

Everything except `/health` and signing in needs a session. The role in brackets is the lowest that may use a route; the others are open to every role.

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
| `GET`    | `/live`                             | Events that say when something changed (see below)                                                    |

## List products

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

## Create a product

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

## Import products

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

## Low stock

A product is low on stock when `stockQuantity <= reorderLevel`. The bell in the header lists those products (emptiest first), the dashboard counts them, and the Products and Inventory pages can filter to them.

## Stock movements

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

## Purchase orders

An order goes from `DRAFT` to `ORDERED` to `RECEIVED`; a draft or placed order can also be `CANCELLED`. Only drafts can be edited, and an order only takes active products of its supplier. The app doesn't send orders to suppliers.

```http
POST /purchase-orders/:orderId/receive
Content-Type: application/json

{ "items": [{ "productId": "…", "quantity": 15 }] }
```

- List every product in the order, with `0` for those that didn't arrive. The order is then closed; what's missing goes in a new order.
- The new status, stock, purchases and history are written in one transaction. The status only changes if the order is still `ORDERED`, so an order can't be received twice.
- Quantities start at a suggestion that brings the stock, including what's already on order, to twice the reorder level.

## Dashboard

`GET /dashboard?range=30d` computes everything from the sales, purchases and expenses tables with SQL aggregations; nothing is pre-calculated.

- **Period:** from the start of the first day (or month, for `12m`) up to now. Every figure is compared with the equally long period just before it, so a half-finished day is never measured against a whole one. `changePercent` is `null` when the previous period was zero.
- **Charts:** one point per day (`7d`, `30d`), week (`90d`) or month (`12m`), with empty buckets filled in as zero (`generate_series`).
- **Popular products:** the top 10 by units sold in the period.

## Live updates

`GET /live?tab=…` is a stream of [server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events). It sends `ready` once connected and `change` after every successful change to products, stock, suppliers or orders. Events don't say what changed; the client asks again for what's on screen.

- A request with an `X-Tab` header isn't announced to the stream opened with the same `tab`, because that page already refreshes itself.
- Streams end after 5 minutes, and browsers then reconnect, which checks the session again. If something changed in between, `change` follows straight away (`Last-Event-ID`).
- At most 200 streams are open at a time; after that the answer is `503`. The client then refreshes every 15 seconds, as it does wherever events don't get through. Hidden tabs disconnect.
- Changes are announced in memory, so this works while the API runs as a single instance.

## Errors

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
