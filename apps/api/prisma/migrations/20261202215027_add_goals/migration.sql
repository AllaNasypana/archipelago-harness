-- CreateEnum
CREATE TYPE "goal_status" AS ENUM ('active', 'completed');

-- CreateTable
CREATE TABLE "goals" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "description" TEXT,
    "priority" SMALLINT NOT NULL,
    "status" "goal_status" NOT NULL DEFAULT 'active',
    "archived_at" TIMESTAMPTZ(3),
    "progress" SMALLINT NOT NULL DEFAULT 0,
    "deadline" DATE,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "goals_project_id_name_key_key" ON "goals"("project_id", "name_key");

-- AddForeignKey
ALTER TABLE "goals" ADD CONSTRAINT "goals_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goals" ADD CONSTRAINT "goals_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- D-02-06: priority is P1..P3 stored as 1..3; Prisma cannot express a CHECK.
ALTER TABLE "goals" ADD CONSTRAINT "goals_priority_check" CHECK ("priority" BETWEEN 1 AND 3);

-- Epic §2.1: progress is a percentage; Prisma cannot express a CHECK.
ALTER TABLE "goals" ADD CONSTRAINT "goals_progress_check" CHECK ("progress" BETWEEN 0 AND 100);
