-- Run this in Supabase SQL Editor to create tables for QUAI Dashboard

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

-- Optional: enable RLS but allow service role full access (default)
-- If using anon key, add policies as needed
