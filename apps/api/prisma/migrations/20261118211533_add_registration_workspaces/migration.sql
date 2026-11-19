-- AlterTable: `time_zone` is added nullable, backfilled with the REG-05 fallback, then made required.
-- `terms_accepted_at` stays null for existing rows: no consent was recorded, and none is invented (A1).
ALTER TABLE "users" ADD COLUMN "time_zone" TEXT;
UPDATE "users" SET "time_zone" = 'UTC';
ALTER TABLE "users" ALTER COLUMN "time_zone" SET NOT NULL;
ALTER TABLE "users" ADD COLUMN "terms_accepted_at" TIMESTAMPTZ(3);

-- CreateEnum
CREATE TYPE "workspace_kind" AS ENUM ('PERSONAL');

-- CreateEnum
CREATE TYPE "membership_role" AS ENUM ('OWNER');

-- CreateTable
CREATE TABLE "workspaces" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "kind" "workspace_kind" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workspaces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memberships" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "membership_role" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "memberships_workspace_id_idx" ON "memberships"("workspace_id");

-- CreateIndex
CREATE UNIQUE INDEX "memberships_user_id_key" ON "memberships"("user_id");

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
