-- Attempts counted for rate limits: failed sign-ins, password reset and confirmation
-- emails, sign-ups, wrong coupon codes and failed order lookups. Subjects (a visitor's IP
-- hash, an email) and details (a coupon code) are stored as salted hashes, never as typed.
-- Rows older than a day are deleted as new ones arrive.
CREATE TABLE IF NOT EXISTS security_rate_hits (
  id BIGSERIAL PRIMARY KEY,
  scope TEXT NOT NULL,
  subject TEXT NOT NULL,
  -- Set when distinct values count rather than attempts, such as different coupon codes.
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_rate_hits_subject ON security_rate_hits (scope, subject, created_at);
CREATE INDEX IF NOT EXISTS idx_security_rate_hits_created ON security_rate_hits (created_at);

ALTER TABLE security_rate_hits ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON security_rate_hits FROM anon, authenticated;
  END IF;
END $$;
