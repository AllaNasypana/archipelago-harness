-- CreateTable
CREATE TABLE "goal_progress_events" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "goal_id" UUID NOT NULL,
    "previous_progress" SMALLINT NOT NULL,
    "new_progress" SMALLINT NOT NULL,
    "note" TEXT,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "goal_progress_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "goal_progress_events_goal_id_occurred_at_id_idx" ON "goal_progress_events"("goal_id", "occurred_at" DESC, "id" DESC);

-- AddForeignKey
ALTER TABLE "goal_progress_events" ADD CONSTRAINT "goal_progress_events_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_progress_events" ADD CONSTRAINT "goal_progress_events_goal_id_workspace_id_fkey" FOREIGN KEY ("goal_id", "workspace_id") REFERENCES "goals"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Hand-written: Prisma cannot express CHECK constraints (BR-016, BR-017).
ALTER TABLE "goal_progress_events" ADD CONSTRAINT "goal_progress_events_previous_progress_check" CHECK ("previous_progress" BETWEEN 0 AND 100);
ALTER TABLE "goal_progress_events" ADD CONSTRAINT "goal_progress_events_new_progress_check" CHECK ("new_progress" BETWEEN 0 AND 100);
ALTER TABLE "goal_progress_events" ADD CONSTRAINT "goal_progress_events_changed_check" CHECK ("new_progress" <> "previous_progress");
