-- The table is generated; the CHECKs and the workspace-revision trigger at the end are
-- hand-written (Prisma cannot express them): the Monday rule as `weeks`, `version` as ADR-012,
-- D-05-20.

-- CreateTable
CREATE TABLE "reflection_answers" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "workspace_id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "went_well" TEXT NOT NULL,
    "did_not_go_as_planned" TEXT NOT NULL,
    "will_change_next_week" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "reflection_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "reflection_answers_workspace_id_week_start_key" ON "reflection_answers"("workspace_id", "week_start");

-- AddForeignKey
ALTER TABLE "reflection_answers" ADD CONSTRAINT "reflection_answers_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheck
ALTER TABLE "reflection_answers" ADD CONSTRAINT "reflection_answers_week_start_monday_check" CHECK (extract(isodow FROM "week_start") = 1);

-- AddCheck
ALTER TABLE "reflection_answers" ADD CONSTRAINT "reflection_answers_version_check" CHECK ("version" >= 1);

-- CreateTrigger
CREATE CONSTRAINT TRIGGER reflection_answers_bump_workspace_revision
  AFTER INSERT OR UPDATE OR DELETE ON "reflection_answers"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION workspaces_bump_revision();
