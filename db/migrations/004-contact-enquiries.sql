-- Messages sent from the contact page. Read them in the Supabase table editor.
CREATE TABLE IF NOT EXISTS contact_enquiries (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'closed')),
  -- Salted hash of the sender's IP, used only to rate-limit the form.
  sender_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_enquiries_sender ON contact_enquiries (sender_hash, created_at DESC);

ALTER TABLE contact_enquiries ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON contact_enquiries FROM anon, authenticated;
  END IF;
END $$;
