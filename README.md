# Mini Billing System (Kabani Billing)

A full-stack microservice billing application built for the **Kabani Tech Round 2 Practical Assessment**. It provides authentication, customer management, invoice creation and payment tracking with integer-cent backend math, asynchronous background job processing with BullMQ/Redis, real-time Socket.IO notifications, a modern light/dark SaaS frontend, and production Docker/Nginx/CI-CD infrastructure deployed on **AWS EC2**.

**Live deployment:** `https://kabani-billing.duckdns.org` (AWS EC2, Sydney `ap-southeast-2`)

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router, JavaScript), Tailwind CSS, `axios`, `lucide-react`, `socket.io-client`, ESLint (`next/core-web-vitals`)
- **API Gateway:** Node.js, Express, `http-proxy-middleware`, Socket.IO (`@socket.io/redis-adapter`)
- **Auth Service:** Node.js, Express, MongoDB Atlas (Mongoose), `bcryptjs`, `jsonwebtoken`
- **Billing Service:** Node.js, Express, MongoDB Atlas (Mongoose), BullMQ, `ioredis`
- **Background Worker:** Node.js, BullMQ Worker, MongoDB Atlas (Mongoose), `@socket.io/redis-emitter`
- **Infrastructure & DevOps:** MongoDB Atlas, Redis, Docker & Docker Compose, Docker Hub, AWS EC2 + Elastic IP, Nginx (reverse proxy + WebSocket), Let's Encrypt (Certbot), DuckDNS, GitHub Actions CI/CD

---

## Architecture

All frontend HTTP requests and WebSocket connections pass exclusively through the **API Gateway** (`http://localhost:4000` locally, or same-origin via Nginx in production).

```text
Browser
   │  HTTPS (443) / HTTP (80)
   ▼
Nginx (on EC2)
   ├── /socket.io/ , /api/ ───► API Gateway (:4000)
   │                                 ├── /api/auth/* ──────────► auth-service (:4001) ──► MongoDB Atlas
   │                                 └── /api/dashboard|customers|invoices|notifications
   │                                                          ──► billing-service (:4002) ──► MongoDB Atlas
   │                                                                    │
   │                                                          BullMQ ("invoice-notifications")
   │                                                                    ▼
   │                                                               Redis (:6379)
   │                                                                    │
   │                                                                    ▼
   │              Socket.IO ◄── Redis Adapter ◄── Redis Emitter ◄── Background Worker ──► MongoDB Atlas
   └── / (pages) ─────────────► Next.js Frontend (:3000)
```

### Folder Structure

```text
billing-app/
├── .env.example                    # Root Docker Compose environment template
├── docker-compose.yml              # Local full-stack Compose (builds from source)
├── docker-compose.prod.yml         # EC2/server Compose (pulls pre-built images from Docker Hub)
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
- **Password:** the value of `SEED_USER_PASSWORD` in your `.env` (default in `.env.example`: `Password123!`; change it on any public server)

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

## Production Deployment on AWS EC2

The app runs on a single **EC2 instance**. GitHub Actions builds the Docker images, pushes them to **Docker Hub**, and then SSHes into EC2 to pull and start them. EC2 never builds images itself. Nginx on the host is the only public entry point (ports 80/443); all containers are reached through it.

```text
git push main ──► GitHub Actions ──► build 5 images ──► Docker Hub
                        │
                        └──► SSH to EC2 ──► git pull ──► docker compose -f docker-compose.prod.yml pull && up -d
```

### 1. Provision AWS resources
| Resource | Setting |
| --- | --- |
| EC2 instance | Amazon Linux 2023 (SSH user `ec2-user`) or Ubuntu 24.04 (`ubuntu`), `t3.small`, 25-30 GiB gp3 encrypted volume |
| Key pair | Create a `.pem` key pair and keep it safe (it is also used for `DEPLOY_SSH_KEY`) |
| Security group (inbound) | `22` SSH (your IP, or `0.0.0.0/0` so GitHub Actions can connect; key-only login), `80` HTTP (`0.0.0.0/0`), `443` HTTPS (`0.0.0.0/0`) |
| Elastic IP | Allocate and associate it with the instance so the address survives stop/start |

Do **not** open ports `3000`, `4000`, `4001`, `4002` or `6379` to the internet. Only Nginx is public.

### 2. Prepare the server (Amazon Linux 2023)
```bash
ssh -i "mini_billing_platform.pem" ec2-user@<elastic-ip>

sudo dnf update -y
sudo dnf install -y docker git nginx augeas-libs
sudo systemctl enable --now docker nginx
sudo usermod -aG docker ec2-user          # log out and back in afterwards

# Docker Compose plugin
sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -SL https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64 \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
docker compose version
```

### 3. Clone the repo and create `.env`
The repo is cloned on the server because the deploy job runs `git pull` there and uses `docker-compose.prod.yml`.
```bash
git clone https://github.com/muhammedShafiKT/assessment-billing-system.git
cd assessment-billing-system
cp .env.example .env
nano .env
```
Key values in the server `.env` (never commit this file):
```dotenv
DOCKERHUB_USERNAME=<your-dockerhub-username>
IMAGE_TAG=latest
NODE_ENV=development            # HTTP only; use "production" once HTTPS is enabled
MONGO_AUTH_URL=mongodb+srv://<user>:<password>@<cluster>/mini_billing_auth?retryWrites=true&w=majority
MONGO_BILLING_URL=mongodb+srv://<user>:<password>@<cluster>/mini_billing?retryWrites=true&w=majority
JWT_ACCESS_SECRET=<openssl rand -hex 32>
JWT_REFRESH_SECRET=<openssl rand -hex 32>
CLIENT_URL=http://<elastic-ip>   # or https://<your-domain> after step 7
NEXT_PUBLIC_API_URL=http://<elastic-ip>
NEXT_PUBLIC_SOCKET_URL=http://<elastic-ip>
NEXT_PUBLIC_SITE_URL=http://<elastic-ip>
```
Use no port numbers and no trailing slash: browsers only talk to Nginx. Also add the server's Elastic IP to **MongoDB Atlas -> Network Access**, otherwise the services cannot connect to the database.

### 4. Nginx reverse proxy
`infra/nginx/billing.conf` is the HTTPS version (used once a domain and certificate exist). For the first HTTP-only deployment, write a plain port-80 config on the server at `/etc/nginx/conf.d/billing.conf`:
```nginx
map $http_upgrade $connection_upgrade { default upgrade; '' close; }

upstream billing_frontend { server 127.0.0.1:3000; keepalive 32; }
upstream billing_gateway  { server 127.0.0.1:4000; keepalive 32; }

server {
    listen 80 default_server;
    server_name <elastic-ip-or-domain>;
    client_max_body_size 10m;

    location /socket.io/ {            # WebSocket upgrade -> gateway
        proxy_pass http://billing_gateway;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400s;
        proxy_buffering off;
    }
    location /api/ {                  # REST API -> gateway
        proxy_pass http://billing_gateway;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    location / {                      # pages -> Next.js frontend
        proxy_pass http://billing_frontend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
```bash
sudo nginx -t && sudo systemctl reload nginx
```
`docker-compose.prod.yml` must publish the frontend and gateway ports on localhost (`127.0.0.1:3000:3000`, `127.0.0.1:4000:4000`), otherwise Nginx returns `502 Bad Gateway`.

### 5. GitHub Actions secrets and variables
Repo -> Settings -> Secrets and variables -> Actions (use **repository** secrets/variables).

| Type | Name | Value |
| --- | --- | --- |
| Secret | `DOCKERHUB_USERNAME` | Docker Hub username |
| Secret | `DOCKERHUB_TOKEN` | Docker Hub access token (Read & Write) |
| Secret | `DEPLOY_HOST` | EC2 Elastic IP |
| Secret | `DEPLOY_USER` | `ec2-user` (or `ubuntu`) |
| Secret | `DEPLOY_SSH_KEY` | Full contents of the `.pem` file (including BEGIN/END lines) |
| Secret | `DEPLOY_PATH` | `/home/ec2-user/assessment-billing-system` |
| Variable | `NEXT_PUBLIC_API_URL` | `http://<elastic-ip>` or `https://<your-domain>` |
| Variable | `NEXT_PUBLIC_SOCKET_URL` | same as above |
| Variable | `NEXT_PUBLIC_SITE_URL` | same as above |

`NEXT_PUBLIC_*` values are baked into the frontend image **at build time**, so changing them requires re-running the workflow.

### 6. Deploy
Push to `main` (or use **Re-run all jobs** in the Actions tab). The pipeline runs backend checks, the frontend lint and build, builds and pushes the 5 images to Docker Hub (`:<commit-sha>` and `:latest`), then SSHes into EC2 to pull and restart the stack with `IMAGE_TAG=<commit-sha>`, and checks `/api/health` and `/login`.

Verify on the server:
```bash
docker ps                          # redis, auth-service, billing-service, worker, gateway, frontend
curl -I http://localhost           # 200 / 3xx through Nginx
curl http://localhost/api/health
```

### 7. Free domain and HTTPS (DuckDNS + Let's Encrypt)
Let's Encrypt cannot issue certificates for a bare IP, so a domain is required. A free one is available from [DuckDNS](https://www.duckdns.org).

1. Create a subdomain (this project uses `kabani-billing.duckdns.org`) and set its **current ip** to the EC2 Elastic IP. Confirm with `nslookup kabani-billing.duckdns.org`.
2. Set `server_name` in `/etc/nginx/conf.d/billing.conf` to the domain and reload Nginx.
3. Install Certbot and issue the certificate (choose "redirect HTTP to HTTPS"):
   ```bash
   sudo python3 -m venv /opt/certbot
   sudo /opt/certbot/bin/pip install certbot certbot-nginx
   sudo ln -sf /opt/certbot/bin/certbot /usr/bin/certbot
   sudo certbot --nginx -d kabani-billing.duckdns.org
   ```
4. Enable auto-renewal:
   ```bash
   sudo dnf install -y cronie && sudo systemctl enable --now crond
   echo "0 3 * * * root /usr/bin/certbot renew -q --nginx" | sudo tee /etc/cron.d/certbot-renew
   ```
5. Switch to HTTPS settings: in the server `.env` set `NODE_ENV=production` and all four URLs to `https://kabani-billing.duckdns.org`; set the three `NEXT_PUBLIC_*` GitHub variables to the same value; then re-run the workflow so the frontend image is rebuilt.

`NODE_ENV=production` should only be used behind HTTPS: auth cookies are marked `Secure` and browsers will not send them over plain HTTP, which makes login appear to succeed and then fail.

### Troubleshooting
| Symptom | Likely cause |
| --- | --- |
| `502 Bad Gateway` from Nginx | Containers not running yet, or ports not published on `127.0.0.1` in `docker-compose.prod.yml` |
| Deploy job times out on SSH | Security group SSH rule only allows your own IP, or wrong `DEPLOY_HOST` |
| `Permission denied (publickey)` | `DEPLOY_SSH_KEY` incomplete, or wrong `DEPLOY_USER` |
| Pull fails with "not found/denied" | Images not pushed, or `DOCKERHUB_USERNAME` missing/wrong in the server `.env` |
| Frontend calls `localhost` | `NEXT_PUBLIC_*` variables were empty when the image was built; set them and re-run the workflow |
| Services cannot reach MongoDB | Server IP missing from Atlas Network Access, or special characters in the password not URL-encoded |
| Login fails over HTTP | `NODE_ENV=production` with plain HTTP (Secure cookies), or `CLIENT_URL` not matching the browser address exactly |
| Certbot fails | DNS record does not point at the server yet, or port 80 is blocked |

Useful logs: `docker compose -f docker-compose.prod.yml logs -f --tail=50 gateway frontend auth-service`.

---

## CI/CD Pipeline (`.github/workflows/ci-cd.yml`)
- **CI (every push & PR to `main`):** Runs `node --check` on all 4 Node.js services, `npm --prefix apps/frontend run lint` + `build`, and builds all 5 Docker images (no push on PRs).
- **Docker Hub Push (push to `main`):** When `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets are configured, a matrix job builds with `docker/build-push-action` (GitHub Actions layer cache) and pushes `billing-auth-service`, `billing-billing-service`, `billing-worker`, `billing-gateway`, and `billing-frontend` (`:<commit-sha>` and `:latest`). The frontend is built with `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL` and `NEXT_PUBLIC_SITE_URL` as build args.
- **EC2 Deploy (push to `main`):** Connects via SSH (`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, optional `DEPLOY_PORT`, `DEPLOY_PATH`), runs `git pull`, then `docker compose -f docker-compose.prod.yml pull` and `up -d --remove-orphans` pinned to the commit SHA, prunes old images, and verifies `/api/health` and `/login`.

---

## Current Status
- **Completed:** Full microservice backend + queue/Socket.IO pipeline, Stitch AI UI redesign with light/dark mode, inline customer creation, print-ready invoice view, app icons & SEO metadata, ESLint setup, all 5 Dockerfiles, `docker-compose.yml` (local build, verified) and `docker-compose.prod.yml` (Docker Hub pull), GitHub Actions CI/CD (verified green: backend checks, frontend build, 5 image pushes, EC2 deploy).
- **Deployed on AWS:** EC2 (`t3.small`, `ap-southeast-2`) with Elastic IP, security group, Docker + Compose, Nginx reverse proxy with WebSocket support, MongoDB Atlas network access, GitHub Actions secrets/variables, and a free DuckDNS domain with a Let's Encrypt certificate and auto-renewal.
- **Possible improvements:** Restrict SSH in the security group again (for example by opening port 22 to the GitHub runner only during a deploy), move secrets to AWS SSM Parameter Store, and migrate to ECR + ECS Fargate behind an ALB for a fully AWS-native setup.
