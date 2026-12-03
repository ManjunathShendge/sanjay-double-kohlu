-- Orders paid through Razorpay. Prices and product names are copied onto each
-- order so later catalog edits never change what a customer bought.

CREATE TABLE IF NOT EXISTS commerce_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  cart_id BIGINT REFERENCES commerce_carts(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'paid', 'cancelled', 'expired')),
  -- Set when a payment arrives that staff must check by hand (late or duplicate payment, stock shortfall).
  needs_review BOOLEAN NOT NULL DEFAULT FALSE,
  review_reason TEXT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  shipping_address JSONB NOT NULL,
  delivery_note TEXT,
  subtotal_minor BIGINT NOT NULL CHECK (subtotal_minor >= 0),
  shipping_minor BIGINT NOT NULL DEFAULT 0 CHECK (shipping_minor >= 0),
  total_minor BIGINT NOT NULL CHECK (total_minor >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commerce_orders_customer ON commerce_orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_commerce_orders_pending ON commerce_orders (expires_at) WHERE status = 'pending_payment';
CREATE INDEX IF NOT EXISTS idx_commerce_orders_cart ON commerce_orders (cart_id);

CREATE TABLE IF NOT EXISTS commerce_order_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES commerce_orders(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_slug TEXT,
  variant_label TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  unit_price_minor BIGINT NOT NULL CHECK (unit_price_minor >= 0),
  line_total_minor BIGINT NOT NULL CHECK (line_total_minor >= 0),
  -- True while this line holds stock in commerce_inventory.quantity_reserved.
  reserved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_commerce_order_items_order ON commerce_order_items (order_id);

-- Audit log of verified payment callbacks and webhooks.
CREATE TABLE IF NOT EXISTS commerce_payment_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL CHECK (source IN ('webhook', 'checkout')),
  event_type TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  payload JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE commerce_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_payment_events ENABLE ROW LEVEL SECURITY;
