CREATE INDEX IF NOT EXISTS idx_items_status_due_at ON items (status, due_at);
CREATE INDEX IF NOT EXISTS idx_items_type_status ON items (type, status);
CREATE INDEX IF NOT EXISTS idx_checkins_kind_created_at ON checkins (kind, created_at);
CREATE INDEX IF NOT EXISTS idx_item_history_item_id_created_at ON item_history (item_id, created_at);
