# SAW Journal — Forex Trading Journal

A production-quality forex trading journal web application built as a monorepo with **Next.js 14 App Router** (frontend) and **Express.js + MongoDB** (backend).

## Features

- **📊 Dashboard** — Win rate, profit factor, total P&L, open positions, win/loss streak, equity curve, drawdown chart
- **📈 Trade Management** — Full CRUD with 30+ data fields, screenshots, tags, partial closes, trade checklist, duplicate, archive
- **📉 Analytics** — Equity curve, drawdown analysis, pair performance breakdown, session statistics, R-multiple distribution
- **🧠 Psychology** — Daily journal entries with emotional state, confidence, discipline, mood tracking and reflections
- **🗂️ Strategy Vault** — Document trading strategies with entry/exit rules, checklists, example screenshots, tags, and win rate tracking
- **🔐 Authentication** — JWT access tokens + HTTP-only refresh tokens, bcrypt password hashing
- **⚙️ Settings** — Profile editing, regional preferences, theme (dark/light), default account, password change, account deletion

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS |
| **State** | Zustand (auth), TanStack Query v5 (server state) |
| **Forms** | React Hook Form + Zod |
| **UI** | shadcn/ui (Radix primitives), Lucide icons, Recharts, lightweight-charts |
| **Toasts** | Sonner |
| **Backend** | Express.js, TypeScript, Zod validation |
| **Database** | MongoDB with Mongoose ODM |
| **Auth** | JWT access tokens, HTTP-only refresh cookies, bcryptjs |
| **Security** | Helmet, CORS, rate limiting, cookie-parser |

---

## Project Structure

```
SAWjournal/
├── client/                          # Next.js frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── (app)/               # Authenticated routes
│   │   │   │   ├── layout.tsx       # AppShell layout (sidebar + header)
│   │   │   │   ├── dashboard/       # Analytics dashboard
│   │   │   │   ├── trades/          # Trade list, create, edit, detail
│   │   │   │   ├── analytics/       # Equity curve, drawdown, pair/session
│   │   │   │   ├── journal/         # Journal list, create, edit, detail
│   │   │   │   ├── strategies/      # Strategy vault CRUD
│   │   │   │   └── settings/        # User settings page
│   │   │   ├── auth/                # Login & register pages
│   │   │   ├── providers.tsx        # QueryClient, Theme, Toaster providers
│   │   │   └── globals.css          # Tailwind + CSS custom properties
│   │   ├── components/
│   │   │   ├── ui/                  # shadcn/ui primitives (Button, Card, etc.)
│   │   │   ├── layout/              # AppShell, ProtectedRoute
│   │   │   ├── dashboard/           # MetricCard
│   │   │   ├── trade/               # TradeForm, QuickTradeModal
│   │   │   ├── journal/             # JournalForm
│   │   │   └── strategies/          # StrategyForm
│   │   ├── lib/
│   │   │   ├── api.ts               # ApiClient with JWT interceptor
│   │   │   └── utils.ts             # Currency, date, number formatters
│   │   ├── store/
│   │   │   └── authStore.ts         # Zustand auth store with persist
│   │   └── types/
│   │       └── index.ts             # Shared TypeScript types/enums
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── next.config.js
│
├── server/                          # Express.js backend
│   ├── src/
│   │   ├── index.ts                 # Express app entry point
│   │   ├── config/
│   │   │   ├── index.ts             # Environment config
│   │   │   └── database.ts          # MongoDB connection
│   │   ├── models/
│   │   │   ├── User.ts              # User model (password hashing hooks)
│   │   │   ├── Account.ts           # Trading account model
│   │   │   ├── Trade.ts             # Trade model (30+ fields)
│   │   │   ├── Strategy.ts          # Strategy model
│   │   │   ├── JournalEntry.ts      # Journal entry model
│   │   │   └── index.ts             # Barrel export
│   │   ├── controllers/
│   │   │   ├── authController.ts    # Auth logic (register, login, refresh, etc.)
│   │   │   ├── tradeController.ts   # Trade CRUD + duplicate + archive
│   │   │   ├── analyticsController.ts # Aggregation pipelines
│   │   │   ├── accountController.ts # Account CRUD
│   │   │   ├── strategyController.ts # Strategy CRUD
│   │   │   └── journalController.ts # Journal CRUD
│   │   ├── routes/                  # Express router definitions
│   │   ├── middlewares/
│   │   │   ├── auth.ts              # JWT authentication middleware
│   │   │   └── errorHandler.ts      # Global error handler
│   │   ├── validators/              # Zod schemas
│   │   ├── types/
│   │   │   └── index.ts             # Server-side types/enums/interfaces
│   │   └── utils/
│   │       └── jwt.ts               # JWT sign/verify helpers
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (LTS recommended)
- **npm** 9+
- **MongoDB** instance (local or [MongoDB Atlas](https://www.mongodb.com/atlas))

### 1. Clone and Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure Environment Variables

Copy the example env file and edit values:

```bash
cd server
cp .env.example .env
```

Edit [`server/.env`](server/.env.example) with your values:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/saw-journal` |
| `JWT_ACCESS_SECRET` | JWT access token secret | (change in production) |
| `JWT_REFRESH_SECRET` | JWT refresh token secret | (change in production) |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime | `7d` |
| `CLIENT_URL` | Frontend URL (for CORS) | `http://localhost:3000` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | `900000` (15 min) |
| `RATE_LIMIT_MAX` | Max requests per window | `100` |

### 3. Start Development Servers

```bash
# Terminal 1 — Start the backend
cd server
npm run dev         # Starts on http://localhost:5000

# Terminal 2 — Start the frontend
cd client
npm run dev         # Starts on http://localhost:3000
```

Open **http://localhost:3000** in your browser.

### 4. Seed the Database (Optional)

```bash
cd server
npm run seed        # Populates a demo user with sample trades and journal entries
```

---

## API Reference

Base URL: `http://localhost:5000/api`

### Authentication

All authenticated endpoints require `Authorization: Bearer <accessToken>` header.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/auth/register` | No | Register new user |
| `POST` | `/auth/login` | No | Login, returns access token |
| `POST` | `/auth/refresh` | Cookie | Refresh access token |
| `POST` | `/auth/logout` | Yes | Logout, clears refresh cookie |
| `GET` | `/auth/me` | Yes | Get current user profile |
| `PATCH` | `/auth/me` | Yes | Update profile/preferences |
| `POST` | `/auth/change-password` | Yes | Change password |
| `DELETE` | `/auth/me` | Yes | Delete account |

#### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "trader@example.com",
  "password": "SecurePass1",
  "fullName": "John Doe",
  "timezone": "America/New_York",
  "preferredCurrency": "USD"
}
```

#### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "trader@example.com",
  "password": "SecurePass1"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "user": { "_id": "...", "email": "...", "fullName": "..." },
    "accessToken": "eyJ..."
  }
}
```

#### Change Password

```http
POST /api/auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "OldPass1",
  "newPassword": "NewPass2"
}
```

#### Delete Account

```http
DELETE /api/auth/me
Authorization: Bearer <token>
Content-Type: application/json

{
  "password": "SecurePass1"
}
```

### Trades

All trade endpoints require authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/trades` | Create trade |
| `GET` | `/trades` | List trades (with filters) |
| `GET` | `/trades/:id` | Get single trade |
| `PATCH` | `/trades/:id` | Update trade |
| `DELETE` | `/trades/:id` | Delete trade |
| `POST` | `/trades/:id/duplicate` | Duplicate trade |
| `PATCH` | `/trades/:id/archive` | Toggle archive status |

#### List Trades (with filters)

```http
GET /api/trades?page=1&limit=25&pair=EUR/USD&status=closed&outcome=win&sort=-createdAt
Authorization: Bearer <token>
```

Query parameters:
- `page` — Page number (default: 1)
- `limit` — Items per page (default: 25, max: 100)
- `pair` — Filter by currency pair
- `status` — `open` | `closed` | `pending`
- `outcome` — `win` | `loss` | `breakeven`
- `direction` — `long` | `short`
- `session` — `asian` | `london` | `new_york`
- `accountId` — Filter by account
- `strategyId` — Filter by strategy
- `isArchived` — `true` | `false`
- `search` — Search pair, notes, tags
- `dateFrom` / `dateTo` — Date range (ISO 8601)
- `sort` — Sort field (prefix with `-` for descending)

### Analytics

All analytics endpoints require authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/analytics/dashboard` | Dashboard summary |
| `GET` | `/analytics/equity-curve` | Equity curve data |
| `GET` | `/analytics/drawdown` | Drawdown periods |
| `GET` | `/analytics/pairs` | Pair performance breakdown |
| `GET` | `/analytics/sessions` | Session performance |
| `GET` | `/analytics/r-distribution` | R-multiple distribution |

```http
GET /api/analytics/dashboard?accountId=<accountId>
GET /api/analytics/equity-curve?days=90&accountId=<accountId>
GET /api/analytics/drawdown?accountId=<accountId>
```

### Accounts

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/accounts` | Yes | Create trading account |
| `GET` | `/accounts` | Yes | List user's accounts |
| `GET` | `/accounts/:id` | Yes | Get account details |
| `PATCH` | `/accounts/:id` | Yes | Update account |
| `DELETE` | `/accounts/:id` | Yes | Delete account |

### Strategies

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/strategies` | Yes | Create strategy |
| `GET` | `/strategies` | Yes | List strategies |
| `GET` | `/strategies/:id` | Yes | Get strategy detail |
| `PATCH` | `/strategies/:id` | Yes | Update strategy |
| `DELETE` | `/strategies/:id` | Yes | Delete strategy |

### Journal

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/journal` | Yes | Create journal entry |
| `GET` | `/journal` | Yes | List entries (with filters) |
| `GET` | `/journal/:id` | Yes | Get entry detail |
| `PATCH` | `/journal/:id` | Yes | Update entry |
| `DELETE` | `/journal/:id` | Yes | Delete entry |

### Health Check

```http
GET /api/health
```

---

## Authentication Flow

1. **Register/Login** — Server returns a short-lived **access token** (JWT, 15 min) in the response body and sets an HTTP-only **refresh token** cookie (7 days)
2. **Authenticated requests** — Client sends `Authorization: Bearer <accessToken>` header
3. **Token refresh** — When the access token expires, the `ApiClient` interceptor automatically calls `/api/auth/refresh` using the HTTP-only cookie to get a new access token without disrupting the user
4. **Logout** — Clears the refresh token cookie server-side

The client-side [`ApiClient`](client/src/lib/api.ts) implements automatic token refresh with request queuing to handle concurrent 401 responses.

---

## Database Models

### User
| Field | Type | Description |
|-------|------|-------------|
| `email` | String, unique | Login email |
| `fullName` | String | Display name |
| `passwordHash` | String | bcrypt hash (not returned in JSON) |
| `avatar` | String? | Avatar URL |
| `timezone` | String? | IANA timezone |
| `preferredCurrency` | String? | Default currency |
| `preferences` | Mixed | `{ theme, defaultAccount }` |
| `refreshToken` | String? | Hashed refresh token |

### Trade
30+ fields covering: instrument, position sizing, entry/exit prices, stop loss, take profit, partial closes, RR ratio, risk/reward, commissions, swap, P&L, emotional state, discipline rating, setup quality, checklist, screenshots, tags, archive status.

### Strategy
Entry/exit rules, timeframes, market conditions, checklists, example screenshots, tags, notes, aggregate stats (win rate, avg RR, total trades).

### Journal Entry
Mood, confidence, emotional state, discipline, stress, focus ratings (1–5 scale), market conditions, learnings, mistakes, achievements, goals.

### Account
Broker name, account name, type (live/demo/prop firm), balance, equity, base currency.

---

## Available Scripts

### Server (`server/`)

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server with hot reload (tsx watch) |
| `npm run build` | Compile TypeScript |
| `npm start` | Run compiled production build |
| `npm run seed` | Seed database with demo data |
| `npm run lint` | Lint with ESLint |

### Client (`client/`)

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Lint with ESLint |

---

## Security

- **Helmet** — Sets secure HTTP headers
- **CORS** — Configured to allow only the client origin
- **Rate Limiting** — 100 requests per 15 minutes per IP on all `/api/` routes
- **Password Hashing** — bcrypt with 12 salt rounds, auto-hash via Mongoose pre-save hook
- **JWT** — Short-lived access tokens (15 min) + HTTP-only refresh cookies (7 days)
- **Input Validation** — All endpoints use Zod schemas for request validation
- **Password Requirements** — Min 8 chars, uppercase, lowercase, number

---

## Design System

- **Dark theme** by default (TradingView-inspired)
- Light theme available via settings
- Custom CSS properties for consistent color tokens
- Tailwind CSS with `tailwindcss-animate` for transitions
- shadcn/ui component library built on Radix primitives
- Responsive design (mobile cards, desktop tables for trade list)

---

## License

Private — All rights reserved.