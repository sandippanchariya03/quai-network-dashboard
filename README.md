# QUAI Network Analytics Dashboard

Full-stack analytics dashboard for the QUAI blockchain using **Next.js (App Router)**, **QUAI RPC**, and **Supabase** for caching.

## Tech Stack

- **Frontend:** Next.js 14+ (App Router), TypeScript, Tailwind CSS
- **Backend:** Next.js Route Handlers (`app/api/*`)
- **Blockchain:** QUAI RPC (`quai_blockNumber`, `quai_getBlockByNumber`, `quai_getBalance`)
- **Database:** Supabase (Postgres) for caching

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

Copy `.env.example` to `.env.local` and configure:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|----------|----------|-------------|
| `QUAI_RPC_URL` | No | Defaults to `https://rpc.quai.network/cyprus1/` |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes* | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes* | Supabase service role key |

\* Supabase is optional — the app works without it (no caching).

### 3. Supabase schema

Run `supabase/schema.sql` in your Supabase SQL Editor:

```sql
CREATE TABLE IF NOT EXISTS blocks (
  block_number bigint PRIMARY KEY,
  timestamp timestamptz,
  tx_count int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wallets (
  address text PRIMARY KEY,
  balance numeric,
  updated_at timestamptz DEFAULT now()
);
```

### 4. Run dev server


```bash
npm run dev
```

> **Note:** If you encounter `Unable to acquire lock` or port errors, run:
> ```bash
> npm run dev:clean
> ```


Open [http://localhost:3000](http://localhost:3000).

## API Routes

| Route | Description |
|-------|-------------|
| `GET /api/network` | Latest block number + timestamp |
| `GET /api/blocks?limit=10` | Latest N blocks (cached <60s) |
| `GET /api/wallet?address=0x...` | Wallet balance in QUAI (cached <60s) |

Default reference wallet: `0x002624Fa55DFf0ca53aF9166B4d44c16a294C4e0`

## Constraints

- **No QuaiScan REST APIs** — uses QUAI RPC only
- All blockchain calls go through backend API routes
- Supabase used for caching to reduce RPC calls
