-- CreateTable
CREATE TABLE "throttle_counters" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "policy" VARCHAR(50) NOT NULL,
    "scope" VARCHAR(20) NOT NULL,
    "key_hash" CHAR(64) NOT NULL,
    "failure_count" INTEGER NOT NULL,
    "last_failure_at" TIMESTAMPTZ(3) NOT NULL,
    "wait_until" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "throttle_counters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "throttle_counters_policy_expires_at_idx" ON "throttle_counters"("policy", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "throttle_counters_policy_scope_key_hash_key" ON "throttle_counters"("policy", "scope", "key_hash");

-- AddCheckConstraint
ALTER TABLE "throttle_counters" ADD CONSTRAINT "throttle_counters_failure_count_check" CHECK ("failure_count" >= 0);
