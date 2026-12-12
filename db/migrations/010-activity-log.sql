-- Append-only activity log for the admin "Logs" screen. Database triggers record every
-- change to accounts, sign-ins, carts, orders, payments, delivery, stock, enquiries,
-- profiles and reviews, whichever code path made it. The app adds what the database
-- cannot see (failed sign-ins, admin page visits, refused access, offers, content).
-- Rows can never be changed or deleted, so the log is a trustworthy record.

CREATE TABLE IF NOT EXISTS activity_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  -- account, auth, security, cart, order, payment, delivery, stock, offer, content, enquiry, review, admin
  category TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'customer', 'guest', 'system')),
  actor_id UUID,
  actor_email TEXT,
  target_type TEXT,
  target_id TEXT,
  summary TEXT NOT NULL,
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- web, app, webhook, studio, database
  source TEXT NOT NULL DEFAULT 'database',
  ip TEXT,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_activity_log_time ON activity_log (occurred_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_category ON activity_log (category, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_actor_email ON activity_log (lower(actor_email), occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_actor_id ON activity_log (actor_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_target ON activity_log (target_type, target_id, occurred_at DESC);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON activity_log FROM anon, authenticated;
  END IF;
END $$;

-- Append-only: no edits, deletes or truncates, from the app or anyone else.
CREATE OR REPLACE FUNCTION activity_log_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'activity_log is append-only';
END $$;

DROP TRIGGER IF EXISTS activity_log_no_change ON activity_log;
CREATE TRIGGER activity_log_no_change BEFORE UPDATE OR DELETE ON activity_log
  FOR EACH ROW EXECUTE FUNCTION activity_log_append_only();
DROP TRIGGER IF EXISTS activity_log_no_truncate ON activity_log;
CREATE TRIGGER activity_log_no_truncate BEFORE TRUNCATE ON activity_log
  FOR EACH STATEMENT EXECUTE FUNCTION activity_log_append_only();

-- Writes one entry. Never raises: a logging problem must not block a sign-in or an order.
-- Inside an app transaction, set_config('app.actor_email', …, true) names the staff member.
CREATE OR REPLACE FUNCTION log_activity(
  p_category TEXT, p_action TEXT, p_actor_type TEXT, p_actor_id UUID, p_actor_email TEXT,
  p_target_type TEXT, p_target_id TEXT, p_summary TEXT, p_detail JSONB DEFAULT '{}'::jsonb,
  p_ip TEXT DEFAULT NULL, p_user_agent TEXT DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_staff TEXT := NULLIF(current_setting('app.actor_email', true), '');
BEGIN
  INSERT INTO public.activity_log (category, action, actor_type, actor_id, actor_email, target_type, target_id, summary, detail, source, ip, user_agent)
  VALUES (
    p_category, p_action,
    CASE WHEN v_staff IS NOT NULL AND p_actor_type <> 'customer' THEN 'admin' ELSE p_actor_type END,
    p_actor_id, COALESCE(p_actor_email, v_staff),
    p_target_type, p_target_id, left(p_summary, 500), COALESCE(p_detail, '{}'::jsonb),
    COALESCE(NULLIF(current_setting('app.source', true), ''), 'database'),
    COALESCE(p_ip, NULLIF(current_setting('app.ip', true), '')),
    left(COALESCE(p_user_agent, NULLIF(current_setting('app.user_agent', true), '')), 400)
  );
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'activity log skipped: %', SQLERRM;
END $$;

-- Accounts: created, confirmed, password or email changed, deleted.
CREATE OR REPLACE FUNCTION activity_auth_users() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity('account', 'account.created', 'customer', NEW.id, NEW.email, 'user', NEW.id::text,
      format('Account created (%s)', COALESCE(NEW.raw_app_meta_data->>'provider', 'email')),
      jsonb_build_object('provider', NEW.raw_app_meta_data->>'provider', 'name', NEW.raw_user_meta_data->>'full_name'));
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
      PERFORM log_activity('account', 'account.email_confirmed', 'customer', NEW.id, NEW.email, 'user', NEW.id::text, 'Email address confirmed');
    END IF;
    IF OLD.encrypted_password IS DISTINCT FROM NEW.encrypted_password AND OLD.encrypted_password IS NOT NULL AND OLD.encrypted_password <> '' THEN
      PERFORM log_activity('security', 'account.password_changed', 'customer', NEW.id, NEW.email, 'user', NEW.id::text, 'Password changed');
    END IF;
    IF OLD.email IS DISTINCT FROM NEW.email THEN
      PERFORM log_activity('security', 'account.email_changed', 'customer', NEW.id, NEW.email, 'user', NEW.id::text,
        'Email address changed', jsonb_build_object('from', OLD.email, 'to', NEW.email));
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM log_activity('account', 'account.deleted', 'customer', OLD.id, OLD.email, 'user', OLD.id::text, 'Account deleted');
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_auth_users ON auth.users;
CREATE TRIGGER activity_auth_users AFTER INSERT OR UPDATE OR DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION activity_auth_users();

-- Sign-ins and sign-outs, with the device's IP address and browser.
CREATE OR REPLACE FUNCTION activity_auth_sessions() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_email TEXT;
  v_row auth.sessions;
BEGIN
  v_row := CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  SELECT email INTO v_email FROM auth.users WHERE id = v_row.user_id;
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity('auth', 'auth.signed_in', 'customer', v_row.user_id, v_email, 'user', v_row.user_id::text,
      'Signed in', '{}'::jsonb, host(v_row.ip), v_row.user_agent);
  ELSE
    PERFORM log_activity('auth', 'auth.signed_out', 'customer', v_row.user_id, v_email, 'user', v_row.user_id::text,
      'Signed out or session ended', '{}'::jsonb, host(v_row.ip), v_row.user_agent);
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_auth_sessions ON auth.sessions;
CREATE TRIGGER activity_auth_sessions AFTER INSERT OR DELETE ON auth.sessions
  FOR EACH ROW EXECUTE FUNCTION activity_auth_sessions();

-- Orders: placed, paid, cancelled, expired, flagged for review.
CREATE OR REPLACE FUNCTION activity_orders() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_actor TEXT := CASE WHEN NEW.customer_id IS NULL THEN 'guest' ELSE 'customer' END;
  v_total TEXT := to_char(NEW.total_minor / 100.0, 'FM99999990.00');
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity('order', 'order.created', v_actor, NEW.customer_id, NEW.email, 'order', NEW.order_number,
      format('Checkout started for ₹%s, awaiting payment', v_total),
      jsonb_build_object('totalMinor', NEW.total_minor, 'pincode', NEW.shipping_address->>'postalCode', 'city', NEW.shipping_address->>'city'));
    RETURN NULL;
  END IF;
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_activity(CASE WHEN NEW.status = 'paid' THEN 'payment' ELSE 'order' END, 'order.' || NEW.status, 'system', NULL, NEW.email, 'order', NEW.order_number,
      CASE NEW.status
        WHEN 'paid' THEN format('Payment of ₹%s received', v_total)
        WHEN 'cancelled' THEN 'Unpaid checkout cancelled'
        WHEN 'expired' THEN 'Payment window expired, stock released'
        ELSE 'Order status changed to ' || NEW.status END,
      jsonb_build_object('from', OLD.status, 'to', NEW.status, 'paymentId', NEW.razorpay_payment_id));
  END IF;
  IF NOT OLD.needs_review AND NEW.needs_review THEN
    PERFORM log_activity('payment', 'order.needs_review', 'system', NULL, NEW.email, 'order', NEW.order_number,
      'Flagged for review: ' || COALESCE(NEW.review_reason, 'payment needs checking'));
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_orders ON commerce_orders;
CREATE TRIGGER activity_orders AFTER INSERT OR UPDATE ON commerce_orders
  FOR EACH ROW EXECUTE FUNCTION activity_orders();

-- Staff work on an order (delivery steps, dates, notes, slips, reviews), with who did it.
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
      ELSE 'Order updated (' || NEW.kind || ')' END,
    d);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_order_events ON commerce_order_events;
CREATE TRIGGER activity_order_events AFTER INSERT ON commerce_order_events
  FOR EACH ROW EXECUTE FUNCTION activity_order_events();

-- Payment callbacks and Razorpay webhooks.
CREATE OR REPLACE FUNCTION activity_payment_events() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_number TEXT;
BEGIN
  SELECT order_number INTO v_number FROM commerce_orders WHERE razorpay_order_id = NEW.razorpay_order_id;
  PERFORM log_activity('payment', 'payment.' || replace(NEW.event_type, 'payment.', ''), 'system', NULL, NULL, 'order', v_number,
    format('Razorpay %s (%s)', NEW.event_type, CASE NEW.source WHEN 'webhook' THEN 'webhook' ELSE 'checkout' END),
    jsonb_build_object('paymentId', NEW.razorpay_payment_id, 'razorpayOrderId', NEW.razorpay_order_id, 'source', NEW.source));
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_payment_events ON commerce_payment_events;
CREATE TRIGGER activity_payment_events AFTER INSERT ON commerce_payment_events
  FOR EACH ROW EXECUTE FUNCTION activity_payment_events();

-- Stock counts set by staff.
CREATE OR REPLACE FUNCTION activity_inventory_events() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  PERFORM log_activity('stock', 'stock.' || NEW.kind, 'admin', NULL, NEW.actor_email, 'sku', NEW.sku,
    CASE NEW.kind
      WHEN 'set' THEN format('Stock for %s set from %s to %s', NEW.sku, COALESCE(NEW.quantity_before::text, '—'), COALESCE(NEW.quantity_after::text, '—'))
      WHEN 'track' THEN format('Started tracking stock for %s', NEW.sku)
      ELSE format('Stopped tracking stock for %s', NEW.sku) END,
    jsonb_build_object('before', NEW.quantity_before, 'after', NEW.quantity_after));
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_inventory_events ON commerce_inventory_events;
CREATE TRIGGER activity_inventory_events AFTER INSERT ON commerce_inventory_events
  FOR EACH ROW EXECUTE FUNCTION activity_inventory_events();

-- Cart: items added, quantities changed, items removed (not when a paid cart is cleared).
CREATE OR REPLACE FUNCTION activity_cart_items() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_status TEXT;
BEGIN
  SELECT status INTO v_status FROM commerce_carts WHERE id = COALESCE(NEW.cart_id, OLD.cart_id);
  IF v_status IS DISTINCT FROM 'open' THEN RETURN NULL; END IF;
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity('cart', 'cart.item_added', 'guest', NULL, NULL, 'sku', NEW.sku,
      format('Added %s × %s to cart', NEW.quantity, COALESCE(NEW.product_snapshot->>'name', NEW.sku)), jsonb_build_object('cartId', NEW.cart_id, 'quantity', NEW.quantity));
  ELSIF TG_OP = 'UPDATE' AND OLD.quantity IS DISTINCT FROM NEW.quantity THEN
    PERFORM log_activity('cart', 'cart.quantity_changed', 'guest', NULL, NULL, 'sku', NEW.sku,
      format('Cart quantity of %s changed from %s to %s', COALESCE(NEW.product_snapshot->>'name', NEW.sku), OLD.quantity, NEW.quantity), jsonb_build_object('cartId', NEW.cart_id));
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM log_activity('cart', 'cart.item_removed', 'guest', NULL, NULL, 'sku', OLD.sku,
      format('Removed %s from cart', COALESCE(OLD.product_snapshot->>'name', OLD.sku)), jsonb_build_object('cartId', OLD.cart_id));
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_cart_items ON commerce_cart_items;
CREATE TRIGGER activity_cart_items AFTER INSERT OR UPDATE OR DELETE ON commerce_cart_items
  FOR EACH ROW EXECUTE FUNCTION activity_cart_items();

-- Contact form messages.
CREATE OR REPLACE FUNCTION activity_enquiries() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  PERFORM log_activity('enquiry', 'enquiry.submitted', 'guest', NULL, NEW.email, 'enquiry', NEW.id::text,
    format('Contact enquiry from %s: %s', NEW.name, NEW.topic), jsonb_build_object('topic', NEW.topic, 'phone', NEW.phone));
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_enquiries ON contact_enquiries;
CREATE TRIGGER activity_enquiries AFTER INSERT ON contact_enquiries
  FOR EACH ROW EXECUTE FUNCTION activity_enquiries();

-- Saved addresses, wishlist and marketing consent.
CREATE OR REPLACE FUNCTION activity_customer_profiles() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_email TEXT;
  v_changes TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- A profile row starts empty and is filled by the update that follows.
  IF TG_OP = 'INSERT' THEN RETURN NULL; END IF;
  SELECT email INTO v_email FROM auth.users WHERE id = NEW.customer_id;
  IF OLD.addresses IS DISTINCT FROM NEW.addresses THEN v_changes := v_changes || 'saved addresses'; END IF;
  IF OLD.wishlist IS DISTINCT FROM NEW.wishlist THEN v_changes := v_changes || 'wishlist'; END IF;
  IF OLD.marketing_consent IS DISTINCT FROM NEW.marketing_consent THEN v_changes := v_changes || 'marketing consent'; END IF;
  IF array_length(v_changes, 1) IS NULL THEN RETURN NULL; END IF;
  PERFORM log_activity('account', 'profile.updated', 'customer', NEW.customer_id, v_email, 'user', NEW.customer_id::text,
    'Updated ' || array_to_string(v_changes, ', '),
    jsonb_build_object('addresses', jsonb_array_length(NEW.addresses), 'wishlist', jsonb_array_length(NEW.wishlist), 'marketingConsent', NEW.marketing_consent));
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_customer_profiles ON commerce_customer_profiles;
CREATE TRIGGER activity_customer_profiles AFTER INSERT OR UPDATE ON commerce_customer_profiles
  FOR EACH ROW EXECUTE FUNCTION activity_customer_profiles();

-- Product reviews.
CREATE OR REPLACE FUNCTION activity_customer_reviews() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_email TEXT;
BEGIN
  SELECT email INTO v_email FROM auth.users WHERE id = NEW.customer_id;
  PERFORM log_activity('review', CASE WHEN TG_OP = 'INSERT' THEN 'review.created' ELSE 'review.updated' END, 'customer', NEW.customer_id, v_email,
    'product', NEW.product_slug, format('%s-star review %s for %s', NEW.rating, CASE WHEN TG_OP = 'INSERT' THEN 'written' ELSE 'edited' END, NEW.product_slug),
    jsonb_build_object('rating', NEW.rating));
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_customer_reviews ON commerce_customer_reviews;
CREATE TRIGGER activity_customer_reviews AFTER INSERT OR UPDATE ON commerce_customer_reviews
  FOR EACH ROW EXECUTE FUNCTION activity_customer_reviews();
