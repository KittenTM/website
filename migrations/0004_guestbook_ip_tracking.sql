ALTER TABLE guestbook_messages ADD COLUMN ip_address TEXT;

CREATE INDEX IF NOT EXISTS idx_guestbook_messages_ip_created
  ON guestbook_messages (ip_address, created_at);
