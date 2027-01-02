-- The GST rate each item was sold at, from the catalog at checkout, so receipts show the
-- tax that applied then. Prices already include it. Empty for orders placed before this.
ALTER TABLE commerce_order_items ADD COLUMN IF NOT EXISTS gst_rate_percent NUMERIC(4, 2)
  CHECK (gst_rate_percent IS NULL OR gst_rate_percent BETWEEN 0 AND 28);

-- The pack's photo (or the product's) at checkout, for the thumbnail on order receipts.
ALTER TABLE commerce_order_items ADD COLUMN IF NOT EXISTS image_url TEXT;
