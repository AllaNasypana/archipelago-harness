-- BR-009 D43, D-06-27: a Goal archived together with its Project carries a mark, so Restore Project
-- brings back exactly those Goals (PRJ-BR-018).
--
-- Deviation from the three statements of pattern 06 (add nullable, backfill, set NOT NULL): every
-- existing row gets the constant `false` from the column default, and no ALTER may follow a row
-- write, because the deferred `goals_bump_workspace_revision` and
-- `goal_transitions_bump_workspace_revision` triggers leave pending events that refuse a later ALTER.
-- The backfill is one statement, so it is atomic however Migrate runs the file.

-- AlterTable
ALTER TABLE "goals" ADD COLUMN     "archived_with_project" BOOLEAN NOT NULL DEFAULT false;

-- The mark is only meaningful on an archived Goal.
ALTER TABLE "goals" ADD CONSTRAINT "goals_archived_with_project_check" CHECK (NOT "archived_with_project" OR "archived_at" IS NOT NULL);

-- D-06-27: each unarchived Goal of an archived Project is archived at the Project's `archived_at`
-- (C2: version + 1, updated_at = now()) with one `archived` transition at that instant.
WITH backfilled AS (
  UPDATE "goals"
  SET "archived_at" = "projects"."archived_at",
      "archived_with_project" = true,
      "version" = "goals"."version" + 1,
      "updated_at" = now()
  FROM "projects"
  WHERE "goals"."project_id" = "projects"."id"
    AND "projects"."archived_at" IS NOT NULL
    AND "goals"."archived_at" IS NULL
  RETURNING "goals"."id", "goals"."workspace_id", "goals"."archived_at"
)
INSERT INTO "goal_transitions" ("workspace_id", "goal_id", "kind", "occurred_at")
SELECT "workspace_id", "id", 'archived', "archived_at" FROM backfilled;
