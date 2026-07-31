-- Phase 1 manuscript, revision and story-domain schema.
-- Target: PostgreSQL 14+. Apply after phase0.sql. Safe to run repeatedly.

BEGIN;

DO $$ BEGIN CREATE TYPE "ManuscriptNodeType" AS ENUM ('VOLUME', 'CHAPTER', 'SCENE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "ManuscriptNodeStatus" AS ENUM ('PLANNED', 'DRAFTING', 'REVIEW_REQUIRED', 'CONFIRMED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "StoryEntityType" AS ENUM ('CHARACTER', 'LOCATION', 'ITEM', 'RULE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "StoryEntityStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "StoryThreadType" AS ENUM ('MYSTERY', 'RELATIONSHIP', 'ITEM', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "StoryThreadStatus" AS ENUM ('OPEN', 'ADVANCING', 'RESOLVED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE projects ADD COLUMN IF NOT EXISTS last_opened_scene_id UUID;

CREATE TABLE IF NOT EXISTS manuscript_nodes (
  id UUID PRIMARY KEY,
  project_id UUID NOT NULL,
  parent_id UUID,
  type "ManuscriptNodeType" NOT NULL,
  title VARCHAR(200) NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  status "ManuscriptNodeStatus" NOT NULL DEFAULT 'PLANNED',
  version INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT manuscript_nodes_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT manuscript_nodes_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES manuscript_nodes(id) ON DELETE CASCADE,
  CONSTRAINT manuscript_nodes_parent_position_key UNIQUE (parent_id, position),
  CONSTRAINT manuscript_nodes_parent_shape_check CHECK (
    (type = 'VOLUME' AND parent_id IS NULL) OR
    (type IN ('CHAPTER', 'SCENE') AND parent_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS manuscript_nodes_project_type_position_idx ON manuscript_nodes (project_id, type, position);
CREATE INDEX IF NOT EXISTS manuscript_nodes_parent_position_idx ON manuscript_nodes (parent_id, position);
CREATE UNIQUE INDEX IF NOT EXISTS manuscript_nodes_root_position_key ON manuscript_nodes (project_id, position) WHERE parent_id IS NULL;

CREATE TABLE IF NOT EXISTS scene_plans (
  scene_id UUID PRIMARY KEY,
  goal VARCHAR(1000) NOT NULL DEFAULT '',
  obstacle VARCHAR(1000) NOT NULL DEFAULT '',
  turn VARCHAR(1000) NOT NULL DEFAULT '',
  result VARCHAR(1000) NOT NULL DEFAULT '',
  pov VARCHAR(200) NOT NULL DEFAULT '',
  location VARCHAR(300) NOT NULL DEFAULT '',
  story_time VARCHAR(200) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT scene_plans_scene_id_fkey FOREIGN KEY (scene_id) REFERENCES manuscript_nodes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS draft_revisions (
  id UUID PRIMARY KEY,
  scene_id UUID NOT NULL,
  parent_id UUID,
  author_id UUID NOT NULL,
  idempotency_key VARCHAR(100) NOT NULL UNIQUE,
  content JSONB NOT NULL,
  plain_text TEXT NOT NULL,
  checksum CHAR(64) NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT draft_revisions_scene_id_fkey FOREIGN KEY (scene_id) REFERENCES manuscript_nodes(id) ON DELETE CASCADE,
  CONSTRAINT draft_revisions_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES draft_revisions(id) ON DELETE SET NULL,
  CONSTRAINT draft_revisions_author_id_fkey FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT draft_revisions_word_count_check CHECK (word_count >= 0)
);
CREATE INDEX IF NOT EXISTS draft_revisions_scene_created_at_idx ON draft_revisions (scene_id, created_at DESC);

CREATE TABLE IF NOT EXISTS scene_documents (
  scene_id UUID PRIMARY KEY,
  current_revision_id UUID NOT NULL UNIQUE,
  confirmed_revision_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT scene_documents_scene_id_fkey FOREIGN KEY (scene_id) REFERENCES manuscript_nodes(id) ON DELETE CASCADE,
  CONSTRAINT scene_documents_current_revision_id_fkey FOREIGN KEY (current_revision_id) REFERENCES draft_revisions(id) ON DELETE RESTRICT,
  CONSTRAINT scene_documents_confirmed_revision_id_fkey FOREIGN KEY (confirmed_revision_id) REFERENCES draft_revisions(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS story_entities (
  id UUID PRIMARY KEY,
  project_id UUID NOT NULL,
  type "StoryEntityType" NOT NULL,
  name VARCHAR(160) NOT NULL,
  status "StoryEntityStatus" NOT NULL DEFAULT 'DRAFT',
  summary VARCHAR(2000) NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_node_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT story_entities_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT story_entities_project_type_name_key UNIQUE (project_id, type, name)
);
CREATE INDEX IF NOT EXISTS story_entities_project_status_type_idx ON story_entities (project_id, status, type);

CREATE TABLE IF NOT EXISTS story_threads (
  id UUID PRIMARY KEY,
  project_id UUID NOT NULL,
  title VARCHAR(200) NOT NULL,
  type "StoryThreadType" NOT NULL DEFAULT 'OTHER',
  status "StoryThreadStatus" NOT NULL DEFAULT 'OPEN',
  description VARCHAR(2000) NOT NULL DEFAULT '',
  start_node_id UUID,
  planned_payoff_node_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT story_threads_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT story_threads_project_title_key UNIQUE (project_id, title)
);
CREATE INDEX IF NOT EXISTS story_threads_project_status_idx ON story_threads (project_id, status);

COMMIT;
