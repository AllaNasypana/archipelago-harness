-- The table is generated; the CHECK and the workspace-revision trigger at the end are hand-written
-- (Prisma cannot express them): the Monday rule as `weeks`, D-05-20. `project_id` has no foreign
-- key on purpose: locking a Project after its Goal would deadlock with Archive.

-- CreateTable
CREATE TABLE "reflection_goals" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "goal_id" UUID NOT NULL,
    "goal_name" TEXT NOT NULL,
    "goal_completed" BOOLEAN NOT NULL,
    "goal_archived" BOOLEAN NOT NULL,
    "project_id" UUID NOT NULL,
    "project_name" TEXT NOT NULL,
    "project_archived" BOOLEAN NOT NULL,

    CONSTRAINT "reflection_goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "reflection_goals_workspace_id_week_start_goal_id_key" ON "reflection_goals"("workspace_id", "week_start", "goal_id");

-- AddForeignKey
ALTER TABLE "reflection_goals" ADD CONSTRAINT "reflection_goals_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reflection_goals" ADD CONSTRAINT "reflection_goals_goal_id_workspace_id_fkey" FOREIGN KEY ("goal_id", "workspace_id") REFERENCES "goals"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheck
ALTER TABLE "reflection_goals" ADD CONSTRAINT "reflection_goals_week_start_monday_check" CHECK (extract(isodow FROM "week_start") = 1);

-- CreateTrigger
CREATE CONSTRAINT TRIGGER reflection_goals_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "reflection_goals"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();
