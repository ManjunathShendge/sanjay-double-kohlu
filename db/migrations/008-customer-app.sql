-- Server-only customer features shared by the storefront and native app.
CREATE TABLE IF NOT EXISTS commerce_customer_profiles (
  customer_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  addresses JSONB NOT NULL DEFAULT '[]',
  wishlist JSONB NOT NULL DEFAULT '[]',
  marketing_consent BOOLEAN NOT NULL DEFAULT false,
  notifications_read_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS commerce_customer_reviews (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_slug TEXT NOT NULL,
  display_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 10 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (customer_id, product_slug)
);
CREATE INDEX IF NOT EXISTS customer_reviews_product ON commerce_customer_reviews(product_slug, created_at DESC);
ALTER TABLE commerce_customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_customer_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON commerce_customer_profiles, commerce_customer_reviews FROM anon, authenticated;
