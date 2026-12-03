CREATE TABLE IF NOT EXISTS commerce_carts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cart_key CHAR(36) NOT NULL,
  status ENUM('open', 'converted', 'abandoned') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_commerce_carts_key (cart_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS commerce_cart_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cart_id BIGINT UNSIGNED NOT NULL,
  sku VARCHAR(191) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price_minor BIGINT UNSIGNED NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  product_snapshot JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_commerce_cart_item (cart_id, sku),
  CONSTRAINT ck_commerce_cart_quantity CHECK (quantity BETWEEN 1 AND 99),
  CONSTRAINT fk_commerce_cart_items_cart FOREIGN KEY (cart_id)
    REFERENCES commerce_carts(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS commerce_inventory (
  sku VARCHAR(191) NOT NULL,
  quantity_available INT UNSIGNED NOT NULL DEFAULT 0,
  quantity_reserved INT UNSIGNED NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (sku),
  CONSTRAINT ck_commerce_reserved CHECK (quantity_reserved <= quantity_available)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS commerce_checkout_drafts (
  id CHAR(36) NOT NULL,
  cart_id BIGINT UNSIGNED NOT NULL,
  status ENUM('pending', 'cancelled', 'converted') NOT NULL DEFAULT 'pending',
  subtotal_minor BIGINT UNSIGNED NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_commerce_checkout_cart (cart_id),
  CONSTRAINT fk_commerce_checkout_cart FOREIGN KEY (cart_id)
    REFERENCES commerce_carts(id) ON DELETE CASCADE
) ENGINE=InnoDB;
