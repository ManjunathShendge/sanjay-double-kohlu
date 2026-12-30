-- Checkout rate limits, and recorded consent. Each order keeps a salted hash of the
-- visitor's IP address (never the address itself), so repeated checkouts and fake cash
-- on delivery orders from one visitor can be refused.

ALTER TABLE commerce_orders ADD COLUMN IF NOT EXISTS client_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_commerce_orders_client
  ON commerce_orders (client_hash, created_at DESC) WHERE client_hash IS NOT NULL;

-- Open cash on delivery orders per phone number, for the per-customer COD limit.
CREATE INDEX IF NOT EXISTS idx_commerce_orders_open_cod
  ON commerce_orders (right(regexp_replace(phone, '[^0-9]', '', 'g'), 10))
  WHERE payment_method = 'cod' AND status = 'paid' AND fulfilment_status <> 'delivered';

-- Consent to the Terms and Privacy Policy, ticked on the checkout and contact forms:
-- the policy version agreed to, and when. Accounts keep theirs in the user's metadata.
ALTER TABLE commerce_orders
  ADD COLUMN IF NOT EXISTS consent_version TEXT,
  ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ;

ALTER TABLE contact_enquiries
  ADD COLUMN IF NOT EXISTS consent_version TEXT,
  ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ;
