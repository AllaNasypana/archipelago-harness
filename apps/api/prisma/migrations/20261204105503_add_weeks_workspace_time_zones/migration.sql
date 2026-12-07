-- CreateTable
CREATE TABLE "workspace_time_zones" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "time_zone" TEXT NOT NULL,
    "effective_from_week" DATE NOT NULL,

    CONSTRAINT "workspace_time_zones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "workspace_time_zones_workspace_id_effective_from_week_key" ON "workspace_time_zones"("workspace_id", "effective_from_week");

-- AddForeignKey
ALTER TABLE "workspace_time_zones" ADD CONSTRAINT "workspace_time_zones_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A week starts on a local Monday (ADR-014).
ALTER TABLE "workspace_time_zones" ADD CONSTRAINT "workspace_time_zones_effective_from_week_monday_check" CHECK (extract(isodow FROM "effective_from_week") = 1);

-- Backfill (D-03-32): one entry per existing Workspace, in its owner's zone, from the week of the owner's registration.
-- An unknown zone name raises an error and fails the migration.
INSERT INTO workspace_time_zones (workspace_id, time_zone, effective_from_week)
SELECT m.workspace_id, u.time_zone, date_trunc('week', u.created_at AT TIME ZONE u.time_zone)::date
FROM memberships m JOIN users u ON u.id = m.user_id
WHERE m.role = 'OWNER';
