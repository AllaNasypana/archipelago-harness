-- CreateIndex
CREATE INDEX "contributions_workspace_id_date_id_idx" ON "contributions"("workspace_id", "date" DESC, "id" DESC);
