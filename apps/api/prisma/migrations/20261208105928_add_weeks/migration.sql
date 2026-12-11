-- CreateTable
CREATE TABLE "weeks" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "finalized_at" TIMESTAMPTZ(3),

    CONSTRAINT "weeks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "weeks_workspace_id_week_start_key" ON "weeks"("workspace_id", "week_start");

-- AddForeignKey
ALTER TABLE "weeks" ADD CONSTRAINT "weeks_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A week starts on a local Monday (ADR-014).
ALTER TABLE "weeks" ADD CONSTRAINT "weeks_week_start_monday_check" CHECK (extract(isodow FROM "week_start") = 1);
