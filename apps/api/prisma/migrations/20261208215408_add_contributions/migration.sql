-- CreateTable
CREATE TABLE "contributions" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "goal_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "note" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "request_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contributions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contributions_workspace_id_request_id_key" ON "contributions"("workspace_id", "request_id");

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_goal_id_workspace_id_fkey" FOREIGN KEY ("goal_id", "workspace_id") REFERENCES "goals"("id", "workspace_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A Contribution is 1 to 1440 whole minutes (BR-012).
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_duration_minutes_check" CHECK ("duration_minutes" BETWEEN 1 AND 1440);
