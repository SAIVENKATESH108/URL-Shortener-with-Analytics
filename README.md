# ⚡ USWA — Full-Stack URL Shortener & Real-Time Click Analytics

[![CI Tests](https://img.shields.io/badge/Tests-11%20Passed-10b981?style=for-the-badge&logo=jest&logoColor=white)](https://jestjs.io/)
[![TypeScript/Node.js](https://img.shields.io/badge/Node.js-18%2B-22c55e?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-3b82f6?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma ORM](https://img.shields.io/badge/Prisma-ORM-06b6d4?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Upstash Redis](https://img.shields.io/badge/Redis-Cache--Aside-ef4444?style=for-the-badge&logo=redis&logoColor=white)](https://upstash.com/)
[![React](https://img.shields.io/badge/React-18-6366f1?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

An enterprise-grade, high-throughput URL shortening and telemetry platform. Engineered with **Redis Write-Through & Cache-Aside architecture**, **asynchronous non-blocking analytics logging**, **PostgreSQL with Prisma ORM**, **JWT session management**, and an interactive **React (Vite) + Recharts intelligence dashboard**.

---

## 🌟 Key Engineering Highlights

- **⚡ Sub-Millisecond Redirects**: Redis in-memory cache resolves short-code lookups in $< 2\text{ms}$, sparing PostgreSQL from read saturation under traffic spikes.
- **📊 30-Day Click Telemetry**: Asynchronously captures timestamp, normalized referrer domain, client browser engine, and operating system without adding redirect latency.
- **🔢 6-Character Base62 Keys**: Cryptographic Base62 generator producing $62^6 \approx 56.8 \text{ billion}$ collision-resistant combinations.
- **🛡️ Idempotency & Duplicate Prevention**: Re-shortening the same destination URL returns the existing short link.
- **🔒 Tiered Rate Limiting**: IP-based rate limiting via `express-rate-limit` (20 URLs/hr for anonymous users) to protect against denial-of-service and bot spam.
- **📱 Instant QR Code Generator**: Generates SVG/Canvas QR codes for any short link with 1-click high-res PNG downloads.
- **🎨 Glassmorphic Cyber UI**: Sleek dark theme with responsive feedback, animated state transitions, and interactive visual charts.

---

## 🏗️ System Architecture & Request Flow

```mermaid
flowchart TD
    Client["Client (Browser / Mobile / cURL)"]
    
    subgraph Frontend_App ["Frontend Client (React 18 + Vite)"]
        UI["Landing Hero / Shortener Card"]
        Dashboard["User Dashboard & Management"]
        AnalyticsViz["Recharts Visualizer (Area & Bar Charts)"]
        QRGen["QR Code PNG Generator"]
    end

    subgraph API_Gateway ["Backend Services (Express.js / Node.js)"]
        RateLimit["Rate Limiter (20 req/hr anonymous)"]
        Validation["Zod Schema Validator (Protocol & Format)"]
        AuthLayer["JWT Auth Middleware (Optional / Required)"]
        RedirectEngine["Redirect Controller"]
        TelemetryLogger["Async Telemetry Service (setImmediate)"]
    end

    subgraph Cache_Layer ["In-Memory Cache (Upstash Redis)"]
        RedisCache[("Redis Store\nKey: link:{shortCode}\nTTL: 7 Days")]
    end

    subgraph Persistence_Layer ["Relational Database (PostgreSQL)"]
        PrismaClient["Prisma ORM Client"]
        PostgresDB[("PostgreSQL\nUsers | Links | Clicks")]
    end

    %% Client Interactions
    Client -->|Web Navigation| UI
    UI -->|API Requests /api/*| RateLimit
    RateLimit --> Validation
    Validation --> AuthLayer

    %% Shorten Creation Flow (Write-Through)
    AuthLayer -->|Write Link Record| PrismaClient
    PrismaClient --> PostgresDB
    AuthLayer -->|Write-Through Cache| RedisCache

    %% High-Speed Redirect Flow (Cache-Aside)
    Client -->|GET /:shortCode| RedirectEngine
    RedirectEngine -->|1. Check Cache First| RedisCache
    RedisCache -->|Cache HIT (<2ms)| RedirectEngine
    RedisCache -.->|Cache MISS| PrismaClient
    PrismaClient -->|Hydrate Cache| RedisCache

    %% Non-Blocking Telemetry Flow
    RedirectEngine -->|2. Non-blocking Dispatch| TelemetryLogger
    TelemetryLogger -.->|Background Insert| PostgresDB
    RedirectEngine -->|3. HTTP 301/302 Redirect| Client
```

---

## 🧠 Software Engineering Design Decisions (Interview Defense)

### 1. Redis Caching: Write-Through vs Cache-Aside
> **Question**: *How is caching structured to optimize read throughput while maintaining data consistency?*
- **Defense**: URL shorteners are heavily asymmetric **read-heavy systems** with typical read-to-write ratios of $100:1$ or higher. Direct database lookups for every click can exhaust connection pools during sudden traffic spikes.
- **Implementation**:
  - **Write-Through on Creation**: When a link is generated, it is persisted to PostgreSQL and immediately cached in Redis (`SET link:{shortCode} {originalUrl, linkId} EX 604800` — 7 days).
  - **Cache-Aside on Redirect**: `GET /:shortCode` checks Redis first. On cache hit ($>95\%$ in steady-state), the server redirects immediately without touching Postgres.
  - **Fault-Tolerant Fallback**: If Redis experiences a network partition, the application catches the error and seamlessly falls back to PostgreSQL without dropping requests.

### 2. HTTP 301 (Permanent) vs HTTP 302/307 (Temporary) Redirects
> **Question**: *Should a URL shortener use HTTP 301 or HTTP 302 redirects?*
- **Trade-off Analysis**:
  - **HTTP 301 (Moved Permanently)**: Browsers and intermediate CDNs cache the target URL indefinitely. While this maximizes speed for repeated visits, **subsequent clicks bypass the backend entirely**, resulting in severely under-counted analytics and loss of referrer tracking.
  - **HTTP 302 (Found) / 307 (Temporary Redirect)**: Forces browsers to request the short code on every click, guaranteeing **100% accurate, real-time telemetry**, at the cost of a single round-trip (which Redis serves in $< 2\text{ms}$).
  - **Architecture**: Configurable via `REDIRECT_STATUS` in `.env` (defaulting to 301, with full support for 302).

### 3. Asynchronous Non-Blocking Telemetry Logging
> **Question**: *How do you record rich click metrics without introducing latency into the redirect pipeline?*
- **Defense**: Redirect speed is paramount for user experience. We decouple click logging from the HTTP response pipeline using Node.js event loop scheduling (`setImmediate`). The HTTP redirect response is emitted immediately to the client, while parsing User-Agents (`ua-parser-js`) and inserting click rows into PostgreSQL executes asynchronously in the background.

### 4. 6-Character Base62 Encoding vs UUID / MD5 Hash
> **Question**: *Why Base62 alphanumeric generation instead of hashing or UUIDs?*
- **Defense**: Base62 (`[0-9a-zA-Z]`) produces clean, URL-safe short strings without special characters (`+`, `/`, `=`). A 6-character Base62 string yields $62^6 \approx 56,800,235,584$ unique combinations ($56.8 \text{ billion}$), keeping URL lengths minimal while remaining collision-resistant.

---

## 🛡️ Security Architecture

| Security Layer | Implementation Details |
| :--- | :--- |
| **Input Sanitization** | Strict Zod validation; rejects `javascript:`, `data:`, `file:`, or malformed URLs with `400 Bad Request`. |
| **Password Hashing** | Cryptographically salted with `bcryptjs` (10 rounds). Plaintext passwords are never stored or logged. |
| **Authentication** | Cryptographic HMAC-SHA256 JWT tokens with 7-day expiration. |
| **IDOR / BOLA Defense** | Enforces ownership checks on link analytics (`link.userId === req.user.id`), rejecting snooping with `403 Forbidden`. |
| **Rate Limiting** | Tiered IP-based throttling via `express-rate-limit` (20 req/hr anonymous; brute-force protection on `/auth`). |
| **SQL Injection Defense** | Parameterized queries handled natively by Prisma ORM. |
| **Transport Security** | SSL/TLS encryption for database (`sslmode=require`) and Redis (`rediss://`). |
| **Security Headers** | Helmet-configured HTTP headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`). |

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

## 🚀 Local Development Setup

### Prerequisites
- **Node.js**: v18.0 or newer
- **PostgreSQL** & **Redis** (Local Docker or cloud services like Neon & Upstash)

### 1. Clone & Configure Environment

```bash
git clone https://github.com/SAIVENKATESH108/URL-Shortener-with-Analytics.git
cd URL-Shortener-with-Analytics

# Setup backend environment
cp backend/.env.example backend/.env

# Setup frontend environment
cp frontend/.env.example frontend/.env
```

### 2. Configure `backend/.env`

```env
PORT=5000
NODE_ENV=development
BASE_URL=http://localhost:5000
CORS_ORIGIN=http://localhost:5173

# PostgreSQL Connection String
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/uswa_db?schema=public

# Redis Connection (or Upstash HTTPS + Token)
REDIS_URL=redis://localhost:6379

JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_EXPIRES_IN=7d
REDIRECT_STATUS=301
```

### 3. Run with Docker Compose (Optional Local DB & Redis)

```bash
docker-compose up -d
```

### 4. Start Development Servers

```bash
# Terminal 1 - Backend
cd backend
npm install
npx prisma db push
npm run dev

# Terminal 2 - Frontend
cd ../frontend
npm install
npm run dev
```
- Open **http://localhost:5173** in your browser.

---

## 🧪 Automated Testing Suite

The project includes an integration test suite built with **Jest** and **Supertest**.

```bash
cd backend
npm test
```

### Coverage Highlights:
```
PASS tests/shorten.test.js
  POST /api/shorten
    √ 1. Should successfully shorten a valid URL and return a 6-character short code
    √ 2. Should return existing shortCode if the same URL is shortened by the same anonymous user
    √ 3. Should reject an invalid URL missing protocol or malformed
    √ 4. Should reject empty payload or javascript: schemes

PASS tests/redirect.test.js
  GET /:shortCode (Redirect)
    √ 1. Should redirect to target URL on database hit and return 301/302
    √ 2. Should redirect directly from Redis cache (Cache HIT)
    √ 3. Should return 404 if short code does not exist

PASS tests/ratelimit.test.js
  Rate Limiting (POST /api/shorten)
    √ Should enforce rate limit (max 20 requests per hour for anonymous IP)

PASS tests/analytics.test.js
  GET /api/analytics/:shortCode
    √ 1. Owner should successfully fetch click count and analytics breakdown
    √ 2. Another user should be forbidden (403) from viewing private analytics
    √ 3. Should return 404 if link does not exist

Test Suites: 4 passed, 4 total
Tests:       11 passed, 11 total
```

---

## 📡 API Reference

### 1. Shorten URL
`POST /api/shorten`
- **Request Body**:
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
      "id": "1050a5cd-6bf8-4a20-9594-94b319924d88",
      "shortCode": "2NJgfh",
      "originalUrl": "https://github.com/google-deepmind",
      "shortUrl": "https://your-domain.com/2NJgfh",
      "userId": null,
      "isExisting": false,
      "createdAt": "2026-08-18T10:42:01.043Z"
    }
  }
  ```

### 2. Redirect Short Code
`GET /:shortCode`
- **Response**: `HTTP 301 / 302 Redirect` to destination URL
- **Response Header**: `X-Cache-Status: HIT` (served from Redis) or `MISS`

### 3. Get Link Analytics
`GET /api/analytics/:shortCode`
- **Headers**: `Authorization: Bearer <token>` *(Required if link is owned by user)*
- **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "data": {
      "link": {
        "id": "1050a5cd-...",
        "shortCode": "2NJgfh",
        "originalUrl": "https://github.com/google-deepmind",
        "createdAt": "2026-08-18T10:42:01.043Z",
        "isOwner": true
      },
      "totalClicks": 142,
      "clicksLast30Days": 142,
      "clicksOverTime": [
        { "date": "2026-08-01", "clicks": 12 },
        { "date": "2026-08-02", "clicks": 28 }
      ],
      "topReferrers": [
        { "referrer": "twitter.com", "count": 86 },
        { "referrer": "Direct / None", "count": 56 }
      ],
      "browserBreakdown": [
        { "browser": "Chrome", "count": 94 },
        { "browser": "Safari", "count": 32 }
      ],
      "osBreakdown": [
        { "os": "Windows", "count": 76 },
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
      "totalLinks": 1,
      "links": [
        {
          "id": "1050a5cd-...",
          "shortCode": "2NJgfh",
          "originalUrl": "https://github.com/google-deepmind",
          "shortUrl": "https://your-domain.com/2NJgfh",
          "totalClicks": 142,
          "createdAt": "2026-08-18T10:42:01.043Z"
        }
      ]
    }
  }
  ```

---

## 🌐 Production Deployment Guide (Vercel Full-Stack)

1. Import the repository on **[Vercel](https://vercel.com)**.
2. Keep **Root Directory** as `./` (Root directory).
3. Set Environment Variables:
   - `DATABASE_URL` = *(Your managed PostgreSQL connection string)*
   - `REDIS_URL` = *(Your Upstash HTTPS / rediss:// URL)*
   - `REDIS_TOKEN` = *(Your Upstash Token)*
   - `JWT_SECRET` = *(32+ character random secret)*
4. Click **Deploy**! Both the React client and Express serverless API deploy together under a single domain.

---

## 📄 License
Distributed under the MIT License. Created as a full-stack portfolio engineering project.