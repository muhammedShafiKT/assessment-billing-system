# Mini Billing System

A full-stack microservice billing application built for the **Kabani Tech Round 2 Practical Assessment**. It provides customer management, invoice creation and payment tracking with integer-cent backend math, asynchronous background job processing with BullMQ/Redis, and real-time Socket.IO notifications.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router, JavaScript), Tailwind CSS, `lucide-react`, `socket.io-client`
- **API Gateway:** Node.js, Express, `http-proxy-middleware`, Socket.IO (`@socket.io/redis-adapter`)
- **Auth Service:** Node.js, Express, MongoDB Atlas (Mongoose), `bcryptjs`, `jsonwebtoken`
- **Billing Service:** Node.js, Express, MongoDB Atlas (Mongoose), BullMQ, `ioredis`
- **Background Worker:** Node.js, BullMQ Worker, MongoDB Atlas (Mongoose), `@socket.io/redis-emitter`
- **Infrastructure:** MongoDB Atlas, Redis (Docker Compose)

---

## Architecture

All frontend HTTP requests and WebSocket connections pass exclusively through the **API Gateway** (`http://localhost:4000`).

```text
Next.js Frontend (:3000)
        │
        ├── HTTP (/api/*) ──────────────────► API Gateway (:4000)
        │                                          ├── /api/auth/* ──────────► auth-service (:4001) ──► MongoDB Atlas
        │                                          └── /api/dashboard|customers|invoices|notifications
        │                                                                   ──► billing-service (:4002) ──► MongoDB Atlas
        │                                                                             │
        │                                                                   BullMQ ("invoice-notifications")
        │                                                                             ▼
        │                                                                        Redis (:6379)
        │                                                                             │
        │                                                                             ▼
        └── WebSocket (Socket.IO) ◄── Redis Adapter ◄── Redis Emitter ◄── Background Worker ──► MongoDB Atlas
```

### Folder Structure

```text
billing-app/
├── docker-compose.yml              # Redis service for local BullMQ & Socket.IO pub/sub
├── .gitignore
├── apps/
│   └── frontend/                   # Next.js App Router frontend (port 3000)
└── services/
    ├── gateway/                    # API Gateway & Socket.IO server (port 4000)
    ├── auth-service/               # Authentication & JWT service (port 4001)
    ├── billing-service/            # Customers, Invoices, Dashboard & Queue producer (port 4002)
    └── worker/                     # BullMQ consumer & MongoDB notification writer
```

---

## Demo Test Account

On startup, `auth-service` automatically seeds a demo user if it does not already exist in MongoDB (configurable via `SEED_USER_*` environment variables in `services/auth-service/.env`):

- **Email:** `demo@kabanitech.com`
- **Password:** `Password123!`

You can also register a new account at `/register`.

---

## Local Setup & Running

### Prerequisites
- Node.js 18+ (tested on Node v24)
- Docker Desktop (for Redis)
- MongoDB Atlas connection string (`mongodb+srv://...`)

### 1. Configure Environment Variables

Copy each `.env.example` to `.env` (or `.env.local` for the frontend) and fill in your values. Ensure `JWT_ACCESS_SECRET` is identical across `auth-service`, `billing-service`, and `gateway`.

- `services/auth-service/.env` (from `services/auth-service/.env.example`):
  - `PORT=4001`, `MONGO_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL=http://localhost:3000`, `SEED_USER_*`
- `services/billing-service/.env` (from `services/billing-service/.env.example`):
  - `PORT=4002`, `MONGO_URL`, `JWT_ACCESS_SECRET`, `CLIENT_URL=http://localhost:3000`, `REDIS_HOST=127.0.0.1`, `REDIS_PORT=6379`
- `services/worker/.env` (from `services/worker/.env.example`):
  - `MONGO_URL`, `REDIS_HOST=127.0.0.1`, `REDIS_PORT=6379`
- `services/gateway/.env` (from `services/gateway/.env.example`):
  - `PORT=4000`, `CLIENT_URL=http://localhost:3000`, `AUTH_SERVICE_URL=http://localhost:4001`, `BILLING_SERVICE_URL=http://localhost:4002`, `JWT_ACCESS_SECRET`, `REDIS_HOST=127.0.0.1`, `REDIS_PORT=6379`
- `apps/frontend/.env.local` (from `apps/frontend/.env.example`):
  - `NEXT_PUBLIC_API_URL=http://localhost:4000`
  - `NEXT_PUBLIC_SOCKET_URL=http://localhost:4000`

### 2. Install Dependencies

```bash
npm --prefix services/auth-service install
npm --prefix services/billing-service install
npm --prefix services/worker install
npm --prefix services/gateway install
npm --prefix apps/frontend install
```

### 3. Start Redis

From `billing-app/`:

```bash
docker compose up -d
```

### 4. Start All Services

Run each in a separate terminal from `billing-app/`:

```bash
npm --prefix services/auth-service run dev     # http://localhost:4001
npm --prefix services/billing-service run dev  # http://localhost:4002
npm --prefix services/worker run dev           # BullMQ worker
npm --prefix services/gateway run dev          # http://localhost:4000
npm --prefix apps/frontend run dev             # http://localhost:3000
```

Open **`http://localhost:3000`** in your browser. (A UI component showcase is also available at `/theme`.)

---

## API Usage (via Gateway `http://localhost:4000`)

Protected endpoints accept either an `Authorization: Bearer <accessToken>` header or the `accesstoken` HTTP-only cookie.

### Auth Service (`/api/auth`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create user account and issue JWT tokens |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password |
| `GET` | `/api/auth/getme` | Required | Get current authenticated user profile |
| `POST` | `/api/auth/refresh` | Cookie/Body | Refresh access token |
| `POST` | `/api/auth/logout` | Public | Clear refresh token and auth cookies |
| `PATCH` | `/api/auth/update-name` | Required | Update user display name |

### Billing Service (`/api/dashboard`, `/api/customers`, `/api/invoices`, `/api/notifications`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard` | Required | Invoice count, total billed, paid amount, unpaid amount, and 5 recent invoices |
| `GET` | `/api/customers?search=` | Required | List customers (optional search by name or email) |
| `GET` | `/api/customers/:id` | Required | Get single customer details |
| `POST` | `/api/customers` | Required | Create customer (`name`, `email`, optional `phone`) |
| `PUT` | `/api/customers/:id` | Required | Update customer details |
| `GET` | `/api/invoices?status=` | Required | List invoices (optional `Paid` or `Unpaid` filter) |
| `GET` | `/api/invoices/:id` | Required | Get invoice details and line items |
| `POST` | `/api/invoices` | Required | Create invoice (calculates totals in integer cents, enqueues notification job) |
| `PUT` | `/api/invoices/:id` | Required | Edit an `Unpaid` invoice (returns `400` if `Paid`) |
| `PATCH` | `/api/invoices/:id/pay` | Required | Mark an `Unpaid` invoice as `Paid` |
| `GET` | `/api/notifications` | Required | List saved notifications and `unreadCount` |
| `PATCH` | `/api/notifications/:id/read` | Required | Mark a single notification as read |
| `PATCH` | `/api/notifications/read-all` | Required | Mark all user notifications as read |

### Precision Money Math
Monetary amounts are parsed from decimal strings into **integer cents** on the backend (`services/billing-service/src/utils/money.js`). Line totals and invoice totals are calculated exclusively on the backend in integer cents (`unitPriceCents`, `lineTotalCents`, `totalAmountCents`) to avoid IEEE-754 floating-point rounding errors.

---

## Queue Processing (Redis + BullMQ)

1. When `POST /api/invoices` saves a new invoice in MongoDB, `billing-service` enqueues an `invoice-created` job into the `invoice-notifications` queue on Redis.
2. Jobs are configured with **3 attempts**, exponential backoff (`2000ms`), and a deterministic `jobId` (`invoice-created-<invoiceId>`).
3. The separate `worker` service processes the job, logs lifecycle events (`active`/`completed`/`failed`), and inserts the notification into MongoDB Atlas.
4. **Duplicate prevention on retries:** `Notification` enforces a unique compound index on `{ userId: 1, invoiceId: 1 }`, and the worker checks for an existing notification before inserting so retries never create duplicate records or duplicate alerts.

---

## Real-Time Notifications (Socket.IO)

1. `gateway` hosts the Socket.IO server backed by `@socket.io/redis-adapter`.
2. During the Socket.IO handshake, `gateway` verifies the client's JWT (`handshake.auth.token`, `Authorization: Bearer`, or `accesstoken` cookie) and joins the socket to the private room `user:<userId>`.
3. After saving a notification to MongoDB, `worker` uses `@socket.io/redis-emitter` to emit `notification:new` only to `user:<userId>`.
4. The frontend listens for `notification:new`, increments the header bell unread badge, adds the notification to the dropdown list, and displays an instant toast notification without refreshing.

---

## Deployment & Incomplete Features (Day 2 Pending)

The core application (Day 1) is complete. The following Day 2 infrastructure items are scheduled next:
- Service `Dockerfile`s (`frontend`, `gateway`, `auth-service`, `billing-service`, `worker`) and full-stack `docker-compose.yml`
- GitHub Actions CI/CD workflow for automated linting/build checks and server deployment
- Nginx reverse proxy configuration with HTTPS (SSL) and WebSocket upgrades (`/socket.io/`) on the Linux test server
