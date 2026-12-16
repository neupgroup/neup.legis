CREATE TYPE "document_creation_method" AS ENUM ('generated', 'uploaded');
CREATE TYPE "document_status" AS ENUM ('active', 'pending', 'trashed', 'deleted');

ALTER TABLE "documents"
  RENAME COLUMN "uploadedBy" TO "created_by";
ALTER TABLE "documents"
  RENAME COLUMN "uploadedOn" TO "created_on";
ALTER TABLE "documents"
  RENAME COLUMN "meta" TO "details";

ALTER TABLE "documents"
  ADD COLUMN "time" TIME(0);

UPDATE "documents"
SET "time" = "date"::TIME(0)
WHERE "date" IS NOT NULL
  AND "date"::TIME(0) <> TIME '00:00:00';

ALTER TABLE "documents"
  ALTER COLUMN "id" TYPE UUID USING "id"::UUID,
  ALTER COLUMN "name" TYPE VARCHAR(256),
  ALTER COLUMN "date" DROP NOT NULL,
  ALTER COLUMN "date" TYPE DATE USING "date"::DATE,
  ALTER COLUMN "url" TYPE VARCHAR(256),
  ADD COLUMN "creation_method" "document_creation_method" NOT NULL DEFAULT 'uploaded',
  ADD COLUMN "status" "document_status" NOT NULL DEFAULT 'active';

ALTER TABLE "documents"
  ALTER COLUMN "creation_method" DROP DEFAULT;

INSERT INTO "documents" (
  "id",
  "name",
  "date",
  "time",
  "url",
  "creation_method",
  "created_on",
  "created_by",
  "details",
  "status"
)
SELECT
  "id"::UUID,
  LEFT("title", 256),
  NULL,
  NULL,
  LEFT(
    '/bridge/api.v1/preview/' ||
    LEFT(COALESCE(NULLIF(BTRIM(REGEXP_REPLACE(LOWER("title"), '[^a-z0-9]+', '-', 'g'), '-'), ''), 'document'), 180) ||
    '--' || "id",
    256
  ),
  'generated'::"document_creation_method",
  "createdAt",
  'system',
  jsonb_build_object(
    'generationData',
    jsonb_build_object(
      'templateId', "templateId",
      'templateData', COALESCE("formData", '{}'::jsonb),
      'htmlContent', "htmlContent"
    )
  ),
  CASE
    WHEN "status" = 'completed' THEN 'active'::"document_status"
    ELSE 'pending'::"document_status"
  END
FROM "generated_documents";

DROP TABLE "generated_documents";
