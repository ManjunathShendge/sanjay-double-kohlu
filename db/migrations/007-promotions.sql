-- Offers and coupon codes, managed by staff in /admin. They live here rather than in
-- Sanity because the Sanity dataset is publicly readable and codes must stay private.

CREATE TABLE IF NOT EXISTS commerce_promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  -- NULL for an automatic offer.
  code TEXT CHECK (code ~ '^[A-Z0-9-]{3,30}$'),
  type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed', 'free_shipping', 'buy_x_get_y')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'archived')),
  percent_off INTEGER CHECK (percent_off BETWEEN 1 AND 100),
  amount_off_minor BIGINT CHECK (amount_off_minor > 0),
  buy_quantity INTEGER CHECK (buy_quantity BETWEEN 1 AND 20),
  get_quantity INTEGER CHECK (get_quantity BETWEEN 1 AND 20),
  -- {productIds, collectionIds, packSizes, excludedProductIds, excludedCollectionIds}
  scope JSONB NOT NULL DEFAULT '{}'::jsonb,
  min_spend_minor BIGINT NOT NULL DEFAULT 0 CHECK (min_spend_minor >= 0),
  min_quantity INTEGER NOT NULL DEFAULT 0 CHECK (min_quantity BETWEEN 0 AND 99),
  max_discount_minor BIGINT CHECK (max_discount_minor > 0),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  stackable BOOLEAN NOT NULL DEFAULT FALSE,
  usage_limit INTEGER CHECK (usage_limit > 0),
  per_customer_limit INTEGER CHECK (per_customer_limit > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
  CHECK (per_customer_limit IS NULL OR usage_limit IS NULL OR per_customer_limit <= usage_limit),
  CHECK (type <> 'percentage' OR percent_off IS NOT NULL),
  CHECK (type <> 'fixed' OR amount_off_minor IS NOT NULL),
  CHECK (type <> 'buy_x_get_y' OR (buy_quantity IS NOT NULL AND get_quantity IS NOT NULL AND percent_off IS NOT NULL))
);

-- An archived offer frees its code for reuse.
CREATE UNIQUE INDEX IF NOT EXISTS idx_commerce_promotions_code
  ON commerce_promotions (code) WHERE code IS NOT NULL AND status <> 'archived';

-- One row per offer used on an order. Reserved while the order awaits payment,
-- redeemed once paid, released if the payment fails or the window runs out.
CREATE TABLE IF NOT EXISTS commerce_promotion_redemptions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  promotion_id UUID NOT NULL REFERENCES commerce_promotions(id) ON DELETE RESTRICT,
  order_id UUID NOT NULL REFERENCES commerce_orders(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  customer_id UUID,
  discount_minor BIGINT NOT NULL CHECK (discount_minor >= 0),
  status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'redeemed', 'released')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (promotion_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_commerce_redemptions_usage
  ON commerce_promotion_redemptions (promotion_id, email) WHERE status <> 'released';
CREATE INDEX IF NOT EXISTS idx_commerce_redemptions_order ON commerce_promotion_redemptions (order_id);

-- What the shopper actually got, copied onto the order so later edits to an offer never change it.
ALTER TABLE commerce_orders
  ADD COLUMN IF NOT EXISTS discount_minor BIGINT NOT NULL DEFAULT 0 CHECK (discount_minor >= 0),
  ADD COLUMN IF NOT EXISTS coupon_code TEXT,
  -- [{promotionId, name, code, type, amountMinor}] in calculation order.
  ADD COLUMN IF NOT EXISTS promotions JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE commerce_orders
  ADD CONSTRAINT commerce_orders_discount_within_total CHECK (discount_minor <= subtotal_minor + shipping_minor);

ALTER TABLE commerce_promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_promotion_redemptions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON commerce_promotions, commerce_promotion_redemptions FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON commerce_promotions, commerce_promotion_redemptions FROM authenticated;
  END IF;
END $$;
