-- The tables are generated; the CHECKs and the workspace-revision triggers at the end are
-- hand-written (Prisma cannot express them): BR-019 bounds, the Monday rule as `weeks`, D-05-20.

-- CreateTable
CREATE TABLE "weekly_plans" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "weekly_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weekly_plan_versions" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "confirmed_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "weekly_plan_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weekly_plan_version_goals" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "goal_id" UUID NOT NULL,
    "planned_attention" SMALLINT NOT NULL,

    CONSTRAINT "weekly_plan_version_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weekly_plan_goal_positions" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "goal_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "weekly_plan_goal_positions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "weekly_plans_workspace_id_week_start_key" ON "weekly_plans"("workspace_id", "week_start");

-- CreateIndex
CREATE UNIQUE INDEX "weekly_plans_id_workspace_id_key" ON "weekly_plans"("id", "workspace_id");

-- CreateIndex
CREATE UNIQUE INDEX "weekly_plan_versions_plan_id_number_key" ON "weekly_plan_versions"("plan_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "weekly_plan_versions_id_workspace_id_key" ON "weekly_plan_versions"("id", "workspace_id");

-- CreateIndex
CREATE UNIQUE INDEX "weekly_plan_version_goals_version_id_goal_id_key" ON "weekly_plan_version_goals"("version_id", "goal_id");

-- CreateIndex
CREATE UNIQUE INDEX "weekly_plan_goal_positions_plan_id_goal_id_key" ON "weekly_plan_goal_positions"("plan_id", "goal_id");

-- AddForeignKey
ALTER TABLE "weekly_plans" ADD CONSTRAINT "weekly_plans_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plan_versions" ADD CONSTRAINT "weekly_plan_versions_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plan_versions" ADD CONSTRAINT "weekly_plan_versions_plan_id_workspace_id_fkey" FOREIGN KEY ("plan_id", "workspace_id") REFERENCES "weekly_plans"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plan_version_goals" ADD CONSTRAINT "weekly_plan_version_goals_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plan_version_goals" ADD CONSTRAINT "weekly_plan_version_goals_version_id_workspace_id_fkey" FOREIGN KEY ("version_id", "workspace_id") REFERENCES "weekly_plan_versions"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plan_version_goals" ADD CONSTRAINT "weekly_plan_version_goals_goal_id_workspace_id_fkey" FOREIGN KEY ("goal_id", "workspace_id") REFERENCES "goals"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plan_goal_positions" ADD CONSTRAINT "weekly_plan_goal_positions_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plan_goal_positions" ADD CONSTRAINT "weekly_plan_goal_positions_plan_id_workspace_id_fkey" FOREIGN KEY ("plan_id", "workspace_id") REFERENCES "weekly_plans"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plan_goal_positions" ADD CONSTRAINT "weekly_plan_goal_positions_goal_id_workspace_id_fkey" FOREIGN KEY ("goal_id", "workspace_id") REFERENCES "goals"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheck
ALTER TABLE "weekly_plans" ADD CONSTRAINT "weekly_plans_week_start_monday_check" CHECK (extract(isodow FROM "week_start") = 1);

-- AddCheck
ALTER TABLE "weekly_plans" ADD CONSTRAINT "weekly_plans_version_check" CHECK ("version" >= 1);

-- AddCheck
ALTER TABLE "weekly_plan_versions" ADD CONSTRAINT "weekly_plan_versions_number_check" CHECK ("number" >= 1);

-- AddCheck
ALTER TABLE "weekly_plan_version_goals" ADD CONSTRAINT "weekly_plan_version_goals_planned_attention_check" CHECK ("planned_attention" BETWEEN 1 AND 100);

-- AddCheck
ALTER TABLE "weekly_plan_goal_positions" ADD CONSTRAINT "weekly_plan_goal_positions_position_check" CHECK ("position" >= 1);

-- CreateTrigger
CREATE CONSTRAINT TRIGGER weekly_plans_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "weekly_plans"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER weekly_plan_versions_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "weekly_plan_versions"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER weekly_plan_version_goals_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "weekly_plan_version_goals"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();

-- CreateTrigger
CREATE CONSTRAINT TRIGGER weekly_plan_goal_positions_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "weekly_plan_goal_positions"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();
