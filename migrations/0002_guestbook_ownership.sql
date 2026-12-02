ALTER TABLE guestbook_messages
  ADD COLUMN owner_token_hash TEXT;

CREATE INDEX IF NOT EXISTS guestbook_messages_owner_token_hash
  ON guestbook_messages(owner_token_hash);
