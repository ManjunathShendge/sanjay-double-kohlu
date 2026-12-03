-- Each order email is claimed before it is sent, so the checkout callback and the
-- Razorpay webhook (which both confirm payment) never send it twice.
ALTER TABLE commerce_orders
  ADD COLUMN IF NOT EXISTS confirmation_email_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS shipped_email_sent_at TIMESTAMPTZ;
