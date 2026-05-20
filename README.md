# Backend Assignment — Rate-Limited API & Product Catalog

A production-style Node.js / Express backend implementing two interview-grade assignments in one repository: a **concurrency-safe rate-limited request API** and a **product catalog with split media storage** for performant listing.

---

## 1. Project Overview

This service exposes two feature areas:

| Part | Base paths | Purpose |
|------|------------|---------|
| **Part 1** | `POST /request`, `GET /stats` | Per-user rolling-window rate limiting (5 req/min) with stats |
| **Part 2** | `POST/GET /products`, `GET /products/:id`, `POST /products/:id/media` | Product catalog with separated media storage |

All persistence is **in-memory** using native `Map` structures. No database is required.

---

## 2. Tech Stack

- **Node.js** (≥ 18)
- **Express.js** — HTTP server and routing
- **express-validator** — request validation
- **uuid** — product IDs
- **nodemon** — development auto-reload
- **Native `Map`** — in-memory storage

---

## 3. Folder Structure

```
src/
├── controllers/       # HTTP handlers (thin)
├── routes/            # Route definitions + validation chains
├── services/          # Business logic
├── middlewares/       # Logger, validation runner, error handler
├── utils/             # Response helpers, validators, per-user lock
├── models/            # Shared constants
├── storage/           # In-memory Map accessors
├── app.js             # Express app wiring
└── server.js          # Server bootstrap + graceful shutdown
```

---

## 4. Setup Instructions

### Prerequisites

- Node.js 18 or newer
- npm

### Installation

```bash
cd backend
npm install
```

### Run

```bash
# Development (nodemon)
npm run dev

# Production
npm start
```

Server listens on **http://localhost:3000** (override with `PORT` env var).

Health check: `GET /health`

---

## 5. API Documentation

### Part 1 — Rate Limited API

#### `POST /request`

Accept a user request if within rate limit.

**Body**

```json
{
  "user_id": "alice",
  "payload": { "action": "sync", "count": 1 }
}
```

| Status | Meaning |
|--------|---------|
| `201` | Accepted |
| `400` | Validation / invalid JSON |
| `429` | Rate limit exceeded |

**201 response**

```json
{
  "success": true,
  "message": "Request accepted"
}
```

**429 response**

```json
{
  "success": false,
  "error": "Rate limit exceeded. Maximum 5 requests per minute per user."
}
```

#### `GET /stats`

Per-user stats for the current rolling window and lifetime rejections.

**200 response**

```json
{
  "users": {
    "alice": {
      "accepted_requests_current_window": 3,
      "rejected_requests_total": 2
    }
  }
}
```

---

### Part 2 — Product Catalog

#### `POST /products`

Create a product.

**Body**

```json
{
  "name": "Wireless Headphones",
  "sku": "WH-100",
  "image_urls": ["https://cdn.example.com/img1.jpg"],
  "video_urls": ["https://cdn.example.com/demo.mp4"]
}
```

| Status | Meaning |
|--------|---------|
| `201` | Created (full product body) |
| `400` | Validation error |
| `409` | Duplicate SKU |

#### `GET /products`

Lightweight paginated list (no full media arrays).

**Query params**

| Param | Default | Max | Description |
|-------|---------|-----|-------------|
| `limit` | `20` | `100` | Page size |
| `offset` | `0` | — | Skip count |

**200 response**

```json
{
  "items": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Wireless Headphones",
      "sku": "WH-100",
      "image_count": 1,
      "video_count": 1,
      "thumbnail_url": "https://cdn.example.com/img1.jpg"
    }
  ],
  "pagination": {
    "limit": 20,
    "offset": 0,
    "total": 1
  }
}
```

#### `GET /products/:id`

Full product including all `image_urls` and `video_urls`.

| Status | Meaning |
|--------|---------|
| `200` | Product found |
| `404` | Not found |

#### `POST /products/:id/media`

Append media URLs to an existing product.

**Body** (at least one non-empty array required)

```json
{
  "image_urls": ["https://cdn.example.com/img2.jpg"]
}
```

| Status | Meaning |
|--------|---------|
| `200` | Updated full product |
| `400` | Validation error |
| `404` | Product not found |

---

## 6. Example cURL Commands

### Rate limiting

```bash
# Accept a request
curl -s -X POST http://localhost:3000/request \
  -H "Content-Type: application/json" \
  -d '{"user_id":"alice","payload":{"task":"import"}}'

# Exceed limit (run 6+ times quickly for same user)
for i in {1..6}; do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3000/request \
    -H "Content-Type: application/json" \
    -d "{\"user_id\":\"alice\",\"payload\":{\"n\":$i}}"
done

# Stats
curl -s http://localhost:3000/stats | jq
```

### Products

```bash
# Create product
curl -s -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Headphones",
    "sku": "WH-100",
    "image_urls": ["https://cdn.example.com/img1.jpg"],
    "video_urls": ["https://cdn.example.com/demo.mp4"]
  }' | jq

# List (paginated, lightweight)
curl -s "http://localhost:3000/products?limit=10&offset=0" | jq

# Get by ID (replace UUID)
curl -s http://localhost:3000/products/PRODUCT_UUID | jq

# Append media
curl -s -X POST http://localhost:3000/products/PRODUCT_UUID/media \
  -H "Content-Type: application/json" \
  -d '{"image_urls":["https://cdn.example.com/img2.jpg"]}' | jq

# Duplicate SKU (409)
curl -s -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Copy","sku":"WH-100"}' | jq
```

### Error cases

```bash
# Invalid JSON
curl -s -X POST http://localhost:3000/request \
  -H "Content-Type: application/json" \
  -d '{invalid}'

# Missing payload
curl -s -X POST http://localhost:3000/request \
  -H "Content-Type: application/json" \
  -d '{"user_id":"bob"}'

# Unknown route
curl -s http://localhost:3000/unknown
```

---

## 7. Validation Rules

### `POST /request`

| Field | Rules |
|-------|-------|
| `user_id` | Required, non-empty string |
| `payload` | Required (any JSON value) |

Malformed JSON → `400` via centralized error handler.

### Products

| Field | Rules |
|-------|-------|
| `name` | Required, non-empty string |
| `sku` | Required, non-empty, unique |
| `image_urls` | Optional array, max 20 URLs |
| `video_urls` | Optional array, max 20 URLs |
| Each URL | Must start with `http://` or `https://`, max length 2048 |

### `POST /products/:id/media`

- At least one of `image_urls` or `video_urls` with ≥ 1 URL
- Same URL rules as above
- Max 20 URLs per array in the request

### Pagination (`GET /products`)

- `limit`: integer 1–100 (default 20)
- `offset`: non-negative integer (default 0)

---

## 8. Rate Limiting Explanation

- **Window**: rolling **60 seconds** (not fixed clock minute).
- **Limit**: **5 accepted** requests per `user_id` in that window.
- **Storage**: `Map<userId, { timestamps[], rejectedTotal }>`.
- On each accepted request, current timestamp (ms) is appended.
- Before checking, timestamps older than `now - 60s` are removed.
- If count ≥ 5 after prune → reject (`429`), increment `rejectedTotal`.
- `GET /stats` prunes stale timestamps and reports current-window accepted count + lifetime rejections.

---

## 9. Concurrency Handling Explanation

Node.js runs JavaScript on a single thread, but **async interleaving** still causes races: two `POST /request` calls for the same user can both read `timestamps.length === 4` before either writes, and both get accepted — violating the limit.

**Solution: per-user async mutex** (`src/utils/userLock.js`)

For each `user_id`, concurrent handlers are chained on a promise queue:

1. Request A acquires the lock for `alice`.
2. Request B for `alice` waits until A finishes (prune → check → record).
3. Only then B runs its critical section.

Different users are not blocked by each other. The critical section in `rateLimitService.processRequest` is: prune → check count → push timestamp or increment reject.

This guarantees **check-and-update atomicity per user** without a database or distributed lock.

---

## 10. Performance Optimization Explanation

Product **core fields** (`id`, `name`, `sku`, `created_at`) live in `productsMap`. **Media arrays** live in `productMediaMap`, keyed by the same product ID.

| Operation | Maps touched | Media loaded? |
|-----------|--------------|---------------|
| `GET /products` (list) | Both, but only reads `.length` and first image for thumbnail | No full array serialization of all URLs in list DTO |
| `GET /products/:id` | Both | Full arrays returned |
| `POST /products` | Writes to both | N/A |

Benefits:

- List endpoint builds lightweight DTOs (`image_count`, `video_count`, `thumbnail_url`) without copying large URL arrays into the response.
- Structure mirrors a real DB split (e.g. `products` table + `product_media` table) and scales to products with many media assets.
- `skuIndex` Map gives O(1) uniqueness checks.

---

## 11. Production Limitations

- **No persistence** — all data lost on restart.
- **Single process** — in-memory state is not shared across instances; horizontal scaling would need Redis or similar.
- **No authentication** — all endpoints are open.
- **No HTTPS** — terminate TLS at a reverse proxy in production.
- **Memory growth** — unbounded users/products until process limits; no TTL eviction for inactive users (except timestamp pruning on access).
- **No request ID / structured logging** — console logger only.

---

## 12. Future Improvements

- Redis-backed rate limiter (sliding window or token bucket) for multi-instance deploys
- PostgreSQL + separate `product_media` table with indexes on `sku`
- Authentication (API keys / JWT) and per-tenant quotas
- OpenAPI (Swagger) spec and contract tests
- Metrics (Prometheus) and distributed tracing
- Background job to evict idle user rate-limit records
- Input size limits per `payload` field
- Sorting/filtering on product list (by name, SKU, created_at)

---

## 13. Assumptions Made

- `user_id` and `sku` are case-sensitive strings.
- Rate limit applies per exact `user_id` string (no normalization).
- `payload` can be any JSON type (object, array, string, number, boolean, null).
- Product list order is **insertion order** (Map iteration order).
- `thumbnail_url` is the first `image_urls` entry, or `null` if none.
- `GET /products/:id` and create responses return the product object directly (not wrapped in `{ data }`).
- Part 1 success/error responses use the shared `{ success, message|error }` format.
- UUID v4 for product IDs; invalid UUID on `:id` routes returns `400`.

---

## 14. API Response Examples

### Validation error (400)

```json
{
  "success": false,
  "error": "Validation failed",
  "details": [
    { "field": "user_id", "message": "user_id is required" }
  ]
}
```

### Duplicate SKU (409)

```json
{
  "success": false,
  "error": "SKU already exists"
}
```

### Product not found (404)

```json
{
  "success": false,
  "error": "Product not found"
}
```

### Full product (201 / 200)

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Wireless Headphones",
  "sku": "WH-100",
  "image_urls": ["https://cdn.example.com/img1.jpg"],
  "video_urls": ["https://cdn.example.com/demo.mp4"],
  "created_at": "2026-05-19T12:00:00.000Z"
}
```

---

## License

MIT
# backend
