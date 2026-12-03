-- Commerce tables are reached only by server code. Remove the default Data API
-- grants so the publishable key gets "permission denied" rather than empty rows.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON commerce_carts, commerce_cart_items, commerce_inventory,
      commerce_orders, commerce_order_items, commerce_payment_events, schema_migrations
      FROM anon, authenticated;
  END IF;
END $$;
