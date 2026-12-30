-- Cash on delivery. A COD order is confirmed at checkout without an online payment:
-- it takes status 'paid' (the "confirmed order" state every queue, email and report
-- already uses) with paid_at as the time it was placed, and records when the delivery
-- person collected the cash. Staff can cancel a COD order the customer refused, which
-- puts its stock back.

ALTER TABLE commerce_orders
  ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'online'
    CHECK (payment_method IN ('online', 'cod')),
  -- Set when a COD order is marked delivered, cleared if that step is undone.
  ADD COLUMN IF NOT EXISTS cash_collected_at TIMESTAMPTZ;

COMMENT ON COLUMN commerce_orders.paid_at IS 'When the order was confirmed: paid online, or placed as cash on delivery.';

-- Order activity, now telling COD orders apart from online payments.
CREATE OR REPLACE FUNCTION activity_orders() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_actor TEXT := CASE WHEN NEW.customer_id IS NULL THEN 'guest' ELSE 'customer' END;
  v_total TEXT := to_char(NEW.total_minor / 100.0, 'FM99999990.00');
  v_cod BOOLEAN := NEW.payment_method = 'cod';
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity('order', 'order.created', v_actor, NEW.customer_id, NEW.email, 'order', NEW.order_number,
      CASE WHEN v_cod THEN format('Cash on delivery checkout for ₹%s', v_total)
        ELSE format('Checkout started for ₹%s, awaiting payment', v_total) END,
      jsonb_build_object('totalMinor', NEW.total_minor, 'pincode', NEW.shipping_address->>'postalCode', 'city', NEW.shipping_address->>'city',
        'paymentMethod', NEW.payment_method));
    RETURN NULL;
  END IF;
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_activity(CASE WHEN NEW.status = 'paid' AND NOT v_cod THEN 'payment' ELSE 'order' END, 'order.' || NEW.status, 'system', NULL, NEW.email, 'order', NEW.order_number,
      CASE
        WHEN NEW.status = 'paid' AND v_cod THEN format('Cash on delivery order placed, ₹%s to collect', v_total)
        WHEN NEW.status = 'paid' THEN format('Payment of ₹%s received', v_total)
        WHEN NEW.status = 'cancelled' AND v_cod THEN 'Cash on delivery order cancelled, stock returned'
        WHEN NEW.status = 'cancelled' THEN 'Unpaid checkout cancelled'
        WHEN NEW.status = 'expired' THEN 'Payment window expired, stock released'
        ELSE 'Order status changed to ' || NEW.status END,
      jsonb_build_object('from', OLD.status, 'to', NEW.status, 'paymentId', NEW.razorpay_payment_id, 'paymentMethod', NEW.payment_method));
  END IF;
  IF OLD.cash_collected_at IS NULL AND NEW.cash_collected_at IS NOT NULL THEN
    PERFORM log_activity('payment', 'order.cash_collected', 'system', NULL, NEW.email, 'order', NEW.order_number,
      format('Cash of ₹%s collected on delivery', v_total), jsonb_build_object('totalMinor', NEW.total_minor));
  END IF;
  IF NOT OLD.needs_review AND NEW.needs_review THEN
    PERFORM log_activity('payment', 'order.needs_review', 'system', NULL, NEW.email, 'order', NEW.order_number,
      'Flagged for review: ' || COALESCE(NEW.review_reason, 'payment needs checking'));
  END IF;
  RETURN NULL;
END $$;

-- Staff work on an order, now including COD cancellations.
CREATE OR REPLACE FUNCTION activity_order_events() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_number TEXT;
  d JSONB := NEW.detail;
BEGIN
  SELECT order_number INTO v_number FROM commerce_orders WHERE id = NEW.order_id;
  PERFORM log_activity(
    CASE WHEN NEW.kind IN ('fulfilment', 'expected-date', 'delayed', 'delay-cleared', 'slip-printed') THEN 'delivery' ELSE 'order' END,
    'order.' || NEW.kind, 'admin', NULL, NEW.actor_email, 'order', v_number,
    CASE NEW.kind
      WHEN 'fulfilment' THEN format('Delivery step: %s → %s', replace(d->>'from', '_', ' '), replace(d->>'to', '_', ' '))
        || COALESCE(' · with ' || (d->>'deliveryPerson'), '') || COALESCE(' · received by ' || (d->>'receivedBy'), '')
      WHEN 'expected-date' THEN 'Expected delivery date set to ' || (d->>'to')
      WHEN 'delayed' THEN 'Marked delayed to ' || (d->>'date') || COALESCE(' · ' || (d->>'reason'), '')
      WHEN 'delay-cleared' THEN 'Delay removed'
      WHEN 'slip-printed' THEN 'Delivery slip printed'
      WHEN 'note' THEN CASE WHEN COALESCE(d->>'note', '') = '' THEN 'Staff note cleared' ELSE 'Staff note updated' END
      WHEN 'review-resolved' THEN 'Payment review marked as resolved'
      WHEN 'cod-cancelled' THEN 'Cash on delivery order cancelled' || COALESCE(' · ' || (d->>'reason'), '')
      ELSE 'Order updated (' || NEW.kind || ')' END,
    d);
  RETURN NULL;
END $$;
