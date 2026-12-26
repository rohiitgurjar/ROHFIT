-- Shared reference foods have a NULL user_id.
-- Custom foods belong to the authenticated user and retain immutable nutrition values.
ALTER TABLE foods ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS source_ref INTEGER;
CREATE INDEX IF NOT EXISTS idx_foods_user_id ON foods(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_foods_reference
    ON foods(source_ref) WHERE source_ref IS NOT NULL AND user_id IS NULL;
