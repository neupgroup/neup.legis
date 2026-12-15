-- Preserve existing templates while moving them to the requested schema.
ALTER TABLE "templates"
  ALTER COLUMN "id" TYPE UUID USING "id"::UUID;

ALTER TABLE "templates"
  ADD COLUMN "fields" JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN "body" TEXT NOT NULL DEFAULT '';

UPDATE "templates"
SET "body" = COALESCE("notes", '');

ALTER TABLE "templates" RENAME COLUMN "createdAt" TO "created_on";
ALTER TABLE "templates" RENAME COLUMN "updatedAt" TO "updated_on";

ALTER TABLE "templates"
  ALTER COLUMN "id" SET DEFAULT gen_random_uuid(),
  DROP COLUMN "language",
  DROP COLUMN "aiRequired",
  DROP COLUMN "format",
  DROP COLUMN "notes";
