-- Fulfilment after payment (packed, shipped, delivered), tracking details, and an
-- audit trail of staff changes to orders and stock. Server code only; RLS stays on.

ALTER TABLE commerce_orders
  ADD COLUMN IF NOT EXISTS fulfilment_status TEXT NOT NULL DEFAULT 'unfulfilled'
    CHECK (fulfilment_status IN ('unfulfilled', 'packed', 'shipped', 'delivered')),
  ADD COLUMN IF NOT EXISTS courier TEXT,
  ADD COLUMN IF NOT EXISTS tracking_number TEXT,
  ADD COLUMN IF NOT EXISTS tracking_url TEXT,
  ADD COLUMN IF NOT EXISTS packed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS staff_note TEXT;

CREATE INDEX IF NOT EXISTS idx_commerce_orders_queue
  ON commerce_orders (status, fulfilment_status, created_at DESC);

CREATE TABLE IF NOT EXISTS commerce_order_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES commerce_orders(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  actor_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commerce_order_events_order ON commerce_order_events (order_id, created_at);

CREATE TABLE IF NOT EXISTS commerce_inventory_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('set', 'track', 'untrack')),
  quantity_before INTEGER,
  quantity_after INTEGER,
  actor_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commerce_inventory_events_sku ON commerce_inventory_events (sku, created_at DESC);

ALTER TABLE commerce_order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_inventory_events ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON commerce_order_events, commerce_inventory_events FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON commerce_order_events, commerce_inventory_events FROM authenticated;
  END IF;
END $$;
