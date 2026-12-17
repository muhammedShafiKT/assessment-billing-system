# Mini Billing System (Kabani Billing)

A full-stack microservice billing application built for the **Kabani Tech Round 2 Practical Assessment**. It provides authentication, customer management, invoice creation and payment tracking with integer-cent backend math, asynchronous background job processing with BullMQ/Redis, real-time Socket.IO notifications, a modern light/dark SaaS frontend, and production Docker/Nginx/CI-CD infrastructure.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router, JavaScript), Tailwind CSS, `axios`, `lucide-react`, `socket.io-client`, ESLint (`next/core-web-vitals`)
- **API Gateway:** Node.js, Express, `http-proxy-middleware`, Socket.IO (`@socket.io/redis-adapter`)
- **Auth Service:** Node.js, Express, MongoDB Atlas (Mongoose), `bcryptjs`, `jsonwebtoken`
- **Billing Service:** Node.js, Express, MongoDB Atlas (Mongoose), BullMQ, `ioredis`
- **Background Worker:** Node.js, BullMQ Worker, MongoDB Atlas (Mongoose), `@socket.io/redis-emitter`
- **Infrastructure & DevOps:** MongoDB Atlas, Redis, Docker & Docker Compose, Nginx (HTTPS + WebSocket proxy), GitHub Actions CI/CD

---

## Architecture

All frontend HTTP requests and WebSocket connections pass exclusively through the **API Gateway** (`http://localhost:4000`, or same-origin via Nginx in production).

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
├── .env.example                    # Root Docker Compose environment template
├── docker-compose.yml              # Local full-stack Compose (builds from source)
├── docker-compose.prod.yml         # EC2/Server Compose (pulls pre-built images from Docker Hub)
├── .github/workflows/ci-cd.yml     # GitHub Actions CI, Docker Hub push, and EC2 pull deploy
├── infra/nginx/billing.conf        # Nginx reverse proxy (HTTPS SSL + /api + /socket.io WebSocket)
├── apps/
│   └── frontend/                   # Next.js 15 App Router frontend (port 3000)
│       ├── Dockerfile
│       ├── .eslintrc.json
│       ├── public/logo.png         # App brand icon
│       └── src/app/                # Pages, SEO routes (robots, sitemap, manifest, opengraph-image, icons)
└── services/
    ├── gateway/                    # API Gateway & Socket.IO server (port 4000) + Dockerfile
    ├── auth-service/               # Authentication & JWT service (port 4001) + Dockerfile
    ├── billing-service/            # Customers, Invoices, Dashboard & Queue producer (port 4002) + Dockerfile
    └── worker/                     # BullMQ consumer & MongoDB notification writer + Dockerfile
```

---

## Implemented Features

### Frontend & Design System (`apps/frontend`)
- **Modern SaaS UI & Theme:** Redesigned UI using Google Stitch tokens (`#4f46e5` indigo accent, `Inter` font, `8px` spacing grid, `rounded-lg` cards, soft shadows) with **Light & Dark mode** (`ThemeToggle`) and a `/theme` component showcase.
- **Responsive Application Shell (`AppShell`):** Fixed left sidebar (slide-over drawer on mobile), top bar with search input, theme toggle, real-time notification bell with unread badge, and user menu.
- **Auth (`/login`, `/register`):** Standalone auth cards with password visibility toggle, inline validation, and Axios interceptors handling JWT bearer tokens + refresh cookie rotation.
- **Dashboard (`/dashboard`):** 4 KPI summary cards, live Paid vs. Unpaid revenue breakdown bar, and 5 recent invoices.
- **Customers (`/customers`):** Customer directory with live search, avatar initials badges, and create/edit modal.
- **Invoices (`/invoices`, `/invoices/[id]`):** Status filter pills (`All`, `Unpaid`, `Paid`), shared Create/Edit modal with **inline customer creation** (auto-opens when no customers exist, or via `New Customer`), line-item calculation preview, print-style invoice detail sheet (`Print` button + `@media print` CSS), and `Mark as Paid` confirmation lock.
- **Branding & SEO:** Custom app icon/favicon (`src/app/icon.png`, `src/app/apple-icon.png`, `public/logo.png`), dynamic `opengraph-image.js`, `manifest.js`, `robots.js`, `sitemap.js`, and per-route metadata layouts.

### Backend & Messaging (`services/*`)
- **Precision Money Math:** Monetary amounts are parsed from decimal strings into **integer cents** (`services/billing-service/src/utils/money.js`). Line totals and invoice totals are calculated exclusively on the backend (`unitPriceCents`, `lineTotalCents`, `totalAmountCents`).
- **Queue Processing (Redis + BullMQ):** `POST /api/invoices` enqueues `invoice-created` jobs (3 attempts, exponential backoff, deterministic `jobId`). `worker` checks `{ userId, invoiceId }` uniqueness before inserting notifications so retries never duplicate records.
- **Real-Time Notifications (Socket.IO):** `gateway` verifies JWT on Socket.IO handshake and joins `user:<userId>`. `worker` emits `notification:new` via `@socket.io/redis-emitter` to update the frontend bell badge, dropdown, and toast alerts live.

---

## Demo Test Account

On startup, `auth-service` automatically seeds a demo user if it does not already exist in MongoDB (configurable via `SEED_USER_*` environment variables in `services/auth-service/.env` or root `.env`):

- **Email:** `demo@kabanitech.com`
- **Password:** `Password123!`

You can also register a new account at `/register`.

---

## Local Setup & Running

### Option A: Run Full Stack with Docker Compose (Recommended)
From `billing-app/`:
1. Copy the root environment template and fill in your MongoDB Atlas URIs and JWT secrets:
   ```bash
   cp .env.example .env
   ```
   For local plain-HTTP Docker testing, use `NODE_ENV=development`, `CLIENT_URL=http://localhost:3000`, `NEXT_PUBLIC_API_URL=http://localhost:4000`, `NEXT_PUBLIC_SOCKET_URL=http://localhost:4000`, and `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
2. Build and start all 6 containers (`redis`, `auth-service`, `billing-service`, `worker`, `gateway`, `frontend`):
   ```bash
   docker compose up -d --build
   ```
3. Verify container health and open **`http://localhost:3000`**:
   ```bash
   docker compose ps
   curl http://127.0.0.1:4000/api/health
   ```

### Option B: Run Services Individually for Local Development

#### Prerequisites
- Node.js 18+ (tested on Node v22/v24)
- Docker Desktop (for Redis)
- MongoDB Atlas connection string (`mongodb+srv://...`)

#### 1. Configure Environment Variables
Copy each `.env.example` to `.env` (or `.env.local` for the frontend) and fill in your values. Ensure `JWT_ACCESS_SECRET` is identical across `auth-service`, `billing-service`, and `gateway`.

- `services/auth-service/.env`: `PORT=4001`, `MONGO_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL=http://localhost:3000`, `SEED_USER_*`
- `services/billing-service/.env`: `PORT=4002`, `MONGO_URL`, `JWT_ACCESS_SECRET`, `CLIENT_URL=http://localhost:3000`, `REDIS_HOST=127.0.0.1`, `REDIS_PORT=6379`
- `services/worker/.env`: `MONGO_URL`, `REDIS_HOST=127.0.0.1`, `REDIS_PORT=6379`
- `services/gateway/.env`: `PORT=4000`, `CLIENT_URL=http://localhost:3000`, `AUTH_SERVICE_URL=http://localhost:4001`, `BILLING_SERVICE_URL=http://localhost:4002`, `JWT_ACCESS_SECRET`, `REDIS_HOST=127.0.0.1`, `REDIS_PORT=6379`
- `apps/frontend/.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:4000`, `NEXT_PUBLIC_SOCKET_URL=http://localhost:4000`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`

#### 2. Install Dependencies & Start Redis + Services
```bash
npm --prefix services/auth-service install
npm --prefix services/billing-service install
npm --prefix services/worker install
npm --prefix services/gateway install
npm --prefix apps/frontend install

docker compose up -d redis

npm --prefix services/auth-service run dev     # http://localhost:4001
npm --prefix services/billing-service run dev  # http://localhost:4002
npm --prefix services/worker run dev           # BullMQ worker
npm --prefix services/gateway run dev          # http://localhost:4000
npm --prefix apps/frontend run dev             # http://localhost:3000
```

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
| `DELETE` | `/api/customers/:id` | Required | Delete customer (blocked with `409` if customer has invoices) |
| `GET` | `/api/invoices?status=` | Required | List invoices (optional `Paid` or `Unpaid` filter) |
| `GET` | `/api/invoices/:id` | Required | Get invoice details and line items |
| `POST` | `/api/invoices` | Required | Create invoice (calculates totals in integer cents, enqueues notification job) |
| `PUT` | `/api/invoices/:id` | Required | Edit an `Unpaid` invoice (returns `400` if `Paid`) |
| `PATCH` | `/api/invoices/:id/pay` | Required | Mark an `Unpaid` invoice as `Paid` |
| `DELETE` | `/api/invoices/:id` | Required | Delete an invoice and its linked notifications |
| `GET` | `/api/notifications` | Required | List saved notifications and `unreadCount` |
| `PATCH` | `/api/notifications/:id/read` | Required | Mark a single notification as read |
| `PATCH` | `/api/notifications/read-all` | Required | Mark all user notifications as read |

---

## Production Deployment (Nginx & CI/CD)

### Nginx Reverse Proxy (`infra/nginx/billing.conf`)
1. Copy `infra/nginx/billing.conf` to `/etc/nginx/sites-available/billing.conf` and replace `billing.example.com` with your server domain.
2. Configure SSL certificates (e.g., via Certbot), symlink to `/etc/nginx/sites-enabled/`, and reload Nginx:
   ```bash
   sudo ln -s /etc/nginx/sites-available/billing.conf /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
   `/api/*` and `/socket.io/*` (with WebSocket `Upgrade`/`Connection` headers) proxy to `127.0.0.1:4000`, and all page routes proxy to `127.0.0.1:3000`.

### GitHub Actions CI/CD & Docker Hub (`.github/workflows/ci-cd.yml`)
- **CI (every push & PR to `main`):** Runs `node --check` on all 4 Node.js services, `npm --prefix apps/frontend run lint` + `build`, and builds all 5 Docker images.
- **Docker Hub Push (push to `main`):** When `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets are configured, tags and pushes `billing-auth-service`, `billing-billing-service`, `billing-worker`, `billing-gateway`, and `billing-frontend` (`:<commit-sha>` and `:latest`). Set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, and `NEXT_PUBLIC_SITE_URL` as GitHub Secrets or Variables so they are baked into the `frontend` image at build time.
- **EC2 Deploy (push to `main`):** Connects via SSH (`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, and optional `DEPLOY_PORT`, `DEPLOY_PATH`), pulls the new commit images with `docker compose -f docker-compose.prod.yml pull`, restarts containers with `up -d --remove-orphans`, and verifies `/api/health` and `/login`.

---

## Current Status & Remaining Server Setup
- **Completed:** Full microservice backend + queue/Socket.IO pipeline, Stitch AI UI redesign with light/dark mode, inline customer creation, print-ready invoice view, app image icons & SEO metadata, ESLint setup, all 5 Dockerfiles + `docker-compose.yml` (verified locally) + `docker-compose.prod.yml` (Docker Hub pull), Nginx SSL/WebSocket config, and GitHub Actions CI/CD workflow.
- **Remaining (Server Provisioning):** Apply `infra/nginx/billing.conf` + SSL certificates on EC2, place `.env` on EC2, and configure GitHub Actions secrets (`DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `NEXT_PUBLIC_*`, `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`).
