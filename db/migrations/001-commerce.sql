-- Carts and inventory. The app connects as the table owner from server code only;
-- RLS without policies keeps these tables closed to the public Supabase Data API.

CREATE TABLE IF NOT EXISTS commerce_carts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cart_key UUID NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'converted', 'abandoned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS commerce_cart_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cart_id BIGINT NOT NULL REFERENCES commerce_carts(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  unit_price_minor BIGINT NOT NULL CHECK (unit_price_minor >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  product_snapshot JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cart_id, sku)
);

-- A SKU without a row here is not stock-tracked and is limited only by Sanity's active flag.
CREATE TABLE IF NOT EXISTS commerce_inventory (
  sku TEXT PRIMARY KEY,
  quantity_available INTEGER NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  quantity_reserved INTEGER NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
  active BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (quantity_reserved <= quantity_available)
);

ALTER TABLE commerce_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_inventory ENABLE ROW LEVEL SECURITY;
