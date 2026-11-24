-- CreateTable
CREATE TABLE "google_auth_flow" (
    "id_hash" CHAR(64) NOT NULL,
    "state" TEXT NOT NULL,
    "nonce" TEXT NOT NULL,
    "code_verifier" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "reason" TEXT,
    "return_to" TEXT,
    "time_zone" TEXT,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "google_auth_flow_pkey" PRIMARY KEY ("id_hash")
);

-- CreateIndex
CREATE INDEX "google_auth_flow_expires_at_idx" ON "google_auth_flow"("expires_at");
