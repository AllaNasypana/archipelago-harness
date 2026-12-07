-- CreateEnum
CREATE TYPE "goal_transition_kind" AS ENUM ('completed', 'reopened', 'archived', 'restored');

-- CreateTable
CREATE TABLE "goal_transitions" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "goal_id" UUID NOT NULL,
    "kind" "goal_transition_kind" NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goal_transitions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "goal_transitions_goal_id_occurred_at_idx" ON "goal_transitions"("goal_id", "occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "goals_id_workspace_id_key" ON "goals"("id", "workspace_id");

-- AddForeignKey
ALTER TABLE "goal_transitions" ADD CONSTRAINT "goal_transitions_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_transitions" ADD CONSTRAINT "goal_transitions_goal_id_workspace_id_fkey" FOREIGN KEY ("goal_id", "workspace_id") REFERENCES "goals"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

