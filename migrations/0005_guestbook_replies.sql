ALTER TABLE guestbook_messages
  ADD COLUMN parent_id INTEGER REFERENCES guestbook_messages(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS guestbook_messages_parent_id
  ON guestbook_messages(parent_id, id);
