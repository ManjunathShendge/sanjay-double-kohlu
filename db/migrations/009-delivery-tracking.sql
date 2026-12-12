-- Own-fleet delivery tracking: Ordered, Packing, Packed, Out for delivery, Delivered.
-- Staff print a slip, hand the parcel to a delivery person, and record each step by
-- hand. Orders carry an expected delivery date, and a revised date when delayed.

ALTER TABLE commerce_orders DROP CONSTRAINT IF EXISTS commerce_orders_fulfilment_status_check;

UPDATE commerce_orders SET fulfilment_status = CASE fulfilment_status
  WHEN 'unfulfilled' THEN 'ordered'
  WHEN 'shipped' THEN 'out_for_delivery'
  ELSE fulfilment_status END
WHERE fulfilment_status IN ('unfulfilled', 'shipped');

ALTER TABLE commerce_orders
  ALTER COLUMN fulfilment_status SET DEFAULT 'ordered',
  ADD CONSTRAINT commerce_orders_fulfilment_status_check
    CHECK (fulfilment_status IN ('ordered', 'packing', 'packed', 'out_for_delivery', 'delivered')),
  -- Days from the customer's delivery zone, copied at checkout.
  ADD COLUMN IF NOT EXISTS delivery_days INTEGER CHECK (delivery_days BETWEEN 0 AND 30),
  -- Set when paid (payment day + delivery_days, India time), or by staff.
  ADD COLUMN IF NOT EXISTS expected_delivery_on DATE,
  -- Set while the order is delayed; shown to the customer instead of the expected date.
  ADD COLUMN IF NOT EXISTS revised_delivery_on DATE,
  ADD COLUMN IF NOT EXISTS delay_reason TEXT,
  ADD COLUMN IF NOT EXISTS packing_at TIMESTAMPTZ,
  -- Who took the parcel out. The phone is shown to the customer while out for delivery.
  ADD COLUMN IF NOT EXISTS delivery_person TEXT,
  ADD COLUMN IF NOT EXISTS delivery_person_phone TEXT,
  -- Who the delivery person handed the parcel to, as they reported it.
  ADD COLUMN IF NOT EXISTS received_by TEXT,
  ADD COLUMN IF NOT EXISTS slip_printed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delayed_email_sent_for DATE,
  ADD COLUMN IF NOT EXISTS delivered_email_sent_at TIMESTAMPTZ;

-- The old courier "shipped" time now means "out for delivery".
COMMENT ON COLUMN commerce_orders.shipped_at IS 'When the order went out for delivery.';
COMMENT ON COLUMN commerce_orders.shipped_email_sent_at IS 'When the out-for-delivery email was sent.';

CREATE INDEX IF NOT EXISTS idx_commerce_orders_due
  ON commerce_orders (COALESCE(revised_delivery_on, expected_delivery_on))
  WHERE status = 'paid' AND fulfilment_status <> 'delivered';
