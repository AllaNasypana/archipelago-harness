-- AlterTable
ALTER TABLE "users" ADD COLUMN "full_name" TEXT;

-- Backfill (D-01-17): local part of the email, display form.
UPDATE "users" SET "full_name" = split_part("email", '@', 1);

ALTER TABLE "users" ALTER COLUMN "full_name" SET NOT NULL;
