# ⚡ USWA — Full-Stack URL Shortener & Real-Time Click Analytics

[![CI Tests](https://img.shields.io/badge/Tests-11%20Passed-emerald?style=flat-square&logo=jest)](https://jestjs.io/)
[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-green?style=flat-square&logo=node.js)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-lightgrey?style=flat-square&logo=express)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-teal?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Redis](https://img.shields.io/badge/Redis-7-red?style=flat-square&logo=redis)](https://redis.io/)
[![React](https://img.shields.io/badge/React-18-cyan?style=flat-square&logo=react)](https://react.dev/)
[![License](https://img.shields.io/badge/License-MIT-purple?style=flat-square)](LICENSE)

A production-grade, full-stack URL shortener engineered for high throughput and low latency. Features **Redis Cache-Aside lookups**, **asynchronous non-blocking click telemetry**, **PostgreSQL with Prisma ORM**, **JWT authentication**, and an interactive **React + Recharts analytics dashboard**.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    Client["Client (Browser / API)"]
    
    subgraph Frontend ["Frontend (React + Vite)"]
        UI["Landing Page / Dashboard"]
        Charts["Recharts Visualizer"]
        QR["QR Code Generator"]
    end

    subgraph API_Gateway ["Backend Service (Node.js + Express)"]
        RateLimiter["express-rate-limit\n(20 req/hr anonymous)"]
        AuthMiddleware["JWT Auth Middleware\n(Optional / Required)"]
        Validator["Zod Input Validation"]
        RedirectController["Redirect Controller"]
        AnalyticsService["Async Click Logger\n(setImmediate / Unblocked)"]
    end

    subgraph Caching_Layer ["In-Memory Cache (Redis)"]
        RedisStore[("Redis\nKey: link:{shortCode}\nTTL: 7 Days")]
    end

    subgraph Database_Layer ["Persistent Storage (PostgreSQL)"]
        PrismaORM["Prisma ORM Client"]
        PostgresDB[("PostgreSQL DB\nUsers | Links | Clicks")]
    end

    %% Flow connections
    Client -->|HTTP Request| UI
    UI -->|API Calls /api/*| RateLimiter
    Client -->|GET /:shortCode| RedirectController
    
    RateLimiter --> Validator
    Validator --> AuthMiddleware
    AuthMiddleware --> PrismaORM
    AuthMiddleware --> RedisStore

    %% Redirect Fast-Path
    RedirectController -->|1. Check Cache| RedisStore
    RedisStore -->|Cache HIT (sub-2ms)| RedirectController
    RedisStore -.->|Cache MISS| PrismaORM
    PrismaORM -->|Fetch Link & Hydrate Cache| RedisStore
    
    %% Async Logging & Response
    RedirectController -->|2. Asynchronous Dispatch| AnalyticsService
    AnalyticsService -.->|Background Write| PostgresDB
    RedirectController -->|3. HTTP 301/302 Redirect| Client
```

---

## 🎯 Core Features

- **⚡ Sub-Millisecond Redirects**: Redis cache layer handles high-volume lookups in $< 2\text{ms}$, shielding PostgreSQL from read saturation.
- **📊 30-Day Click Telemetry**: Asynchronously logs every redirect (timestamp, normalized referrer domain, user-agent parsed into browser engine & OS) without adding latency to the redirect.
- **🔢 6-Character Base62 Encoding**: Generates collision-resistant compact keys from a $62^6 \approx 56.8 \text{ billion}$ address space with automated collision detection.
- **🛡️ Idempotent Duplicate Prevention**: Prevents duplicate short codes when the same user submits the same destination URL.
- **🔒 Tiered Rate Limiting**: Enforces strict IP-based rate limits (20 URLs/hour) for anonymous users while granting higher thresholds to authenticated accounts.
- **📱 QR Code Generation & Export**: Generates high-res QR codes for any short link with 1-click PNG downloads.
- **🎨 Glassmorphic React Dashboard**: Sleek dark-mode interface built with React 18, Vite, Lucide Icons, and Recharts.

---

## 🧠 Software Engineering Design Decisions (Interview Defense)

### 1. Redis Caching Strategy (Write-Through + Cache-Aside)
> **Question**: *Why introduce Redis instead of querying PostgreSQL directly on every redirect?*
- **Defense**: URL shorteners are **read-heavy systems** with typical read-to-write ratios exceeding $100:1$. Querying disk-backed relational databases for every redirect introduces connection pool exhaustion and elevated P99 response times during traffic spikes (e.g., viral social media posts).
- **Implementation**: We implement a hybrid pattern:
  1. **Write-Through on Creation**: When a new short link is generated, it is persisted to PostgreSQL and simultaneously written to Redis (`SET link:{shortCode} {originalUrl, linkId} EX 604800`).
  2. **Cache-Aside on Redirect**: `GET /:shortCode` queries Redis first. On cache hit ($>95\%$ in steady-state), the server immediately issues the HTTP redirect without touching Postgres.
  3. **Fault-Tolerant Fallback**: If Redis crashes or experiences a network partition, the application catches the exception and falls back to direct database reads without dropping requests.

### 2. HTTP 301 (Permanent) vs HTTP 302/307 (Temporary) Redirects
> **Question**: *Should a URL shortener use HTTP 301 or HTTP 302 redirect status codes?*
- **Defense**:
  - **HTTP 301 (Moved Permanently)**: Browsers and intermediate HTTP caches cache 301 responses indefinitely. While this maximizes speed on repeated clicks, **subsequent visits bypass the backend entirely**, resulting in severe under-counting of click analytics and loss of referrer data.
  - **HTTP 302 (Found) / 307 (Temporary Redirect)**: Forces client browsers to hit the server on every navigation, ensuring **100% accurate, real-time analytics, geolocation, and referrer tracking**, at the expense of a single low-latency roundtrip (which our Redis layer makes $< 2\text{ms}$).
  - **Our Solution**: We support configurable redirection via `REDIRECT_STATUS` in `.env` (defaulting to 301 per requirements, with full architectural support for 302 for real-time tracking).

### 3. Asynchronous Non-Blocking Telemetry Logging
> **Question**: *How do you record rich click analytics without slowing down the end-user's redirect?*
- **Defense**: User redirect latency is critical. We decouple click logging from the HTTP response pipeline using Node.js event loop scheduling (`setImmediate`). The HTTP redirect response is sent to the client immediately, while parsing user-agents (`ua-parser-js`) and persisting click records to PostgreSQL executes in the background.

---

## 🗄️ Database Schema (Prisma ORM)

```prisma
model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String   @map("password_hash")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  links Link[]

  @@map("users")
}

model Link {
  id          String   @id @default(uuid())
  shortCode   String   @unique @map("short_code")
  originalUrl String   @map("original_url") @db.Text
  userId      String?  @map("user_id")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  user   User?   @relation(fields: [userId], references: [id], onDelete: Cascade)
  clicks Click[]

  @@index([shortCode])
  @@index([userId])
  @@index([userId, originalUrl])
  @@map("links")
}

model Click {
  id        String   @id @default(uuid())
  linkId    String   @map("link_id")
  timestamp DateTime @default(now())
  referrer  String?  @db.VarChar(500)
  userAgent String?  @map("user_agent") @db.Text
  browser   String?  @db.VarChar(100)
  os        String?  @db.VarChar(100)
  country   String?  @db.VarChar(100)
  ip        String?  @db.VarChar(45)

  link Link @relation(fields: [linkId], references: [id], onDelete: Cascade)

  @@index([linkId])
  @@index([linkId, timestamp])
  @@map("clicks")
}
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js**: v18.0+ (`node -v`)
- **Docker** & **Docker Compose** (Optional, for local DB/Redis)

### 1. Clone & Configure Environment Variables

```bash
cd D:/Freshstart/USWA

# Backend configuration
cp backend/.env.example backend/.env

# Frontend configuration
cp frontend/.env.example frontend/.env
```

### 2. Start PostgreSQL & Redis with Docker Compose

```bash
docker-compose up -d
```
*(If running without Docker, supply standard connection strings in `backend/.env` e.g., from [Neon.tech](https://neon.tech) and [Upstash.com](https://upstash.com)).*

### 3. Setup Backend

```bash
cd backend
npm install
npx prisma db push      # Push schema to database
npm run dev             # Starts Express server on http://localhost:5000
```

### 4. Setup Frontend

```bash
cd ../frontend
npm install
npm run dev             # Starts Vite dev server on http://localhost:5173
```

---

## 🧪 Automated Testing Suite

The project includes an automated integration test suite written with **Jest** and **Supertest**.

```bash
cd backend
npm test
```

### Test Coverage Highlights:
- ✅ **`POST /api/shorten`**: Validates URL formatting, generates 6-char base62 code, enforces duplicate idempotency.
- ✅ **`POST /api/shorten` (Validation)**: Rejects malformed strings, javascript injection protocols, and empty payloads (HTTP 400).
- ✅ **`GET /:shortCode`**: Verifies HTTP 301 redirect and cache header validation (`X-Cache-Status: HIT / MISS`).
- ✅ **Rate Limiter**: Verifies 20-request hourly IP threshold kicks in with HTTP 429.
- ✅ **`GET /api/analytics/:shortCode`**: Validates 30-day click bucketing, browser/OS aggregation, and link ownership access controls.

---

## 📡 API Reference

### 1. Shorten URL
`POST /api/shorten`
- **Headers**: `Authorization: Bearer <token>` *(Optional)*
- **Body**:
  ```json
  {
    "url": "https://github.com/google-deepmind"
  }
  ```
- **Response** (`201 Created` / `200 OK`):
  ```json
  {
    "success": true,
    "message": "Short link created successfully.",
    "data": {
      "id": "c7a8b190-7d72-4cf4-91b5-1c713bdf2aa1",
      "shortCode": "k9F2pA",
      "originalUrl": "https://github.com/google-deepmind",
      "shortUrl": "http://localhost:5000/k9F2pA",
      "userId": null,
      "isExisting": false,
      "createdAt": "2026-08-18T10:00:00.000Z"
    }
  }
  ```

### 2. Redirect Short Link
`GET /:shortCode`
- **Response**: `HTTP 301 / 302 Redirect` to `originalUrl`
- **Header**: `X-Cache-Status: HIT` or `X-Cache-Status: MISS`

### 3. Get Link Analytics
`GET /api/analytics/:shortCode`
- **Headers**: `Authorization: Bearer <token>` *(Required if link belongs to a user)*
- **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "data": {
      "link": {
        "id": "c7a8b190-...",
        "shortCode": "k9F2pA",
        "originalUrl": "https://github.com/google-deepmind",
        "createdAt": "2026-08-18T10:00:00.000Z",
        "isOwner": true
      },
      "totalClicks": 142,
      "clicksLast30Days": 142,
      "clicksOverTime": [
        { "date": "2026-07-20", "clicks": 5 },
        { "date": "2026-07-21", "clicks": 18 }
      ],
      "topReferrers": [
        { "referrer": "twitter.com", "count": 85 },
        { "referrer": "Direct / None", "count": 42 }
      ],
      "browserBreakdown": [
        { "browser": "Chrome 120", "count": 94 },
        { "browser": "Safari 17", "count": 32 }
      ],
      "osBreakdown": [
        { "os": "Windows 10", "count": 76 },
        { "os": "macOS", "count": 48 }
      ]
    }
  }
  ```

### 4. List User Links
`GET /api/links`
- **Headers**: `Authorization: Bearer <token>` *(Required)*
- **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "data": {
      "totalLinks": 3,
      "links": [
        {
          "id": "...",
          "shortCode": "k9F2pA",
          "originalUrl": "https://github.com/google-deepmind",
          "shortUrl": "http://localhost:5000/k9F2pA",
          "totalClicks": 142,
          "createdAt": "2026-08-18T10:00:00.000Z"
        }
      ]
    }
  }
  ```

---

## 🌐 Production Deployment Guide

### 1. Database (PostgreSQL) — [Neon](https://neon.tech) or [Supabase](https://supabase.com)
1. Create a free PostgreSQL instance on Neon or Supabase.
2. Copy the pooled connection string into `DATABASE_URL`.

### 2. Redis Cache — [Upstash](https://upstash.com)
1. Create a free serverless Redis database on Upstash.
2. Copy the `rediss://...` connection URL into `REDIS_URL`.

### 3. Backend Deployment — [Render](https://render.com)
1. Create a new **Web Service** pointing to your repository's `/backend` directory.
2. Build Command: `npm install && npx prisma generate`
3. Start Command: `node src/server.js`
4. Set Environment Variables:
   - `DATABASE_URL` = *(Your Neon PostgreSQL URL)*
   - `REDIS_URL` = *(Your Upstash Redis URL)*
   - `JWT_SECRET` = *(Generate 32+ character random string)*
   - `BASE_URL` = `https://your-backend.onrender.com`
   - `CORS_ORIGIN` = `https://your-frontend.vercel.app`
   - `REDIRECT_STATUS` = `301`

### 4. Frontend Deployment — [Vercel](https://vercel.com) / [Netlify](https://netlify.com)
1. Import repository on Vercel with Root Directory set to `frontend`.
2. Framework Preset: **Vite**.
3. Set Environment Variable:
   - `VITE_API_URL` = `https://your-backend.onrender.com`
4. Deploy! The included `vercel.json` ensures single-page routing works seamlessly.

---

## 📄 License
MIT License. Created as a full-stack portfolio demonstration project.
#   U R L - S h o r t e n e r - w i t h - A n a l y t i c s  
 