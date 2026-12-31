-- Guest orders, from any device. Each order gets a secret key that goes in its email
-- links (and to the app after a lookup), so they open anywhere without signing in.
-- Existing orders get their own key: the default is worked out per row.
ALTER TABLE commerce_orders ADD COLUMN IF NOT EXISTS access_key UUID NOT NULL DEFAULT gen_random_uuid();

-- Guest orders are linked to an account with the same proven email when its owner signs in.
CREATE INDEX IF NOT EXISTS idx_commerce_orders_guest_email
  ON commerce_orders (lower(email)) WHERE customer_id IS NULL;

-- Failed order lookups (order number with the checkout email or phone), to limit guessing
-- per visitor and per order. Rows older than a day are deleted as new failures arrive.
CREATE TABLE IF NOT EXISTS commerce_order_lookups (
  id BIGSERIAL PRIMARY KEY,
  client_hash TEXT NOT NULL,
  order_number TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commerce_order_lookups_client ON commerce_order_lookups (client_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_commerce_order_lookups_order ON commerce_order_lookups (order_number, created_at);
CREATE INDEX IF NOT EXISTS idx_commerce_order_lookups_created ON commerce_order_lookups (created_at);

ALTER TABLE commerce_order_lookups ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON commerce_order_lookups FROM anon, authenticated;
  END IF;
END $$;
