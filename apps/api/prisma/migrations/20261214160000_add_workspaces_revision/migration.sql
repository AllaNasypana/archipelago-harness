-- AlterTable: the Workspace revision (D-05-20), three statements so existing rows get 0 (pattern 06).
ALTER TABLE "workspaces" ADD COLUMN "revision" BIGINT;

UPDATE "workspaces" SET "revision" = 0;

ALTER TABLE "workspaces" ALTER COLUMN "revision" SET NOT NULL, ALTER COLUMN "revision" SET DEFAULT 0;
