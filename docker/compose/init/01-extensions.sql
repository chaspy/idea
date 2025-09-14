-- Enable PGroonga extension for Japanese full-text search
CREATE EXTENSION IF NOT EXISTS pgroonga;

-- Enable pgvector extension for vector similarity search (when available)
-- CREATE EXTENSION IF NOT EXISTS vector;

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Set up PGroonga tokenizer for Japanese
SET pgroonga.enable_wal = on;
SET pgroonga.log_level = notice;

-- Create custom text search configuration for Japanese
-- This will be used for full-text search on patent documents
COMMENT ON EXTENSION pgroonga IS 'PGroonga for Japanese full-text search on patent data';
-- COMMENT ON EXTENSION vector IS 'pgvector for semantic similarity search on patent abstracts';