-- Align the SQL extension version without rewriting the approved embeddings.
-- PROD already has 0.8.2. DEV must first expose the same platform default:
-- Supabase ignores explicit UPDATE TO versions for non-superusers.
DO $release_vector$
DECLARE current_version text;
BEGIN
  SELECT extversion INTO STRICT current_version FROM pg_extension WHERE extname='vector';
  IF current_version='0.8.0' THEN
    IF (SELECT default_version FROM pg_available_extensions WHERE name='vector')<>'0.8.2' THEN
      RAISE EXCEPTION 'Platform pgvector default must be 0.8.2 before this migration';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_extension_update_paths('vector')
                   WHERE source='0.8.0' AND target='0.8.2' AND path IS NOT NULL) THEN
      RAISE EXCEPTION 'No supported pgvector upgrade path';
    END IF;
    ALTER EXTENSION vector UPDATE;
  ELSIF current_version<>'0.8.2' THEN
    RAISE EXCEPTION 'Unexpected pgvector version: %',current_version;
  END IF;
  IF (SELECT extversion FROM pg_extension WHERE extname='vector')<>'0.8.2' THEN
    RAISE EXCEPTION 'pgvector version postcondition failed';
  END IF;
END;
$release_vector$;
